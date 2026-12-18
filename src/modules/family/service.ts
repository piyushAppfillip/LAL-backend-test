import { randomUUID } from 'crypto';
import { isUUID } from 'class-validator';
import { ENV } from '@/config/env.config';
import { s3 } from '@/config/aws-s3.config';
import { MessageUtil, S3Util } from '@/utils';
import { familyRepository } from './repo';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { AppDataSource } from '@/config/data-source';
import { FamilyMember, FamilyPair } from './model';
import { FAMILY_ERROR_MESSAGES } from './message';
import { BadRequestException, NotFoundException } from '@/exceptions';
import { userPhotoService } from '@/modules/user-photo/service';
import { subscriptionService } from '@/modules/subscription/service';
import { CompareFamilyDto, CreateFamilyMemberDto, UpdateFamilyMemberDto } from './dto';
import {
  AnalyzedFaceImage,
  FaceCompareUtil,
  FaceComparison,
  FaceImageTooLargeError,
  FaceNotFoundError,
} from '@/utils/face-compare.util';

const ME = 'me';
const MAX_MEMBERS = 12;
/* ***** Without an active subscription the owner can have this many members. ***** */
const FREE_MEMBERS = 1;

/* ***** AWS errors that mean "this image cannot be analyzed" (a 400, not a server error). ***** */
const IMAGE_ERRORS = [
  'InvalidParameterException',
  'InvalidImageFormatException',
  'InvalidS3ObjectException',
];

type LocalizedMessage = { en: string; fr: string; es: string; ar: string };

/* ***** Per-request cache of analyzed faces ('me' or member id) and the members involved. ***** */
interface FaceContext {
  ownerId: string;
  languageCode: string;
  members: Map<string, Pick<FamilyMember, 'id' | 's3Key' | 'score' | 'parts'>>;
  images: Map<string, Promise<AnalyzedFaceImage>>;
}

interface PairResult {
  score: number;
  parts: number[];
  scoreB: number | null;
  partsB: number[] | null;
}

class FamilyService {
  async getFamily(ownerId: string) {
    const [members, pairs] = await Promise.all([
      familyRepository.findMembersByOwnerId(ownerId),
      familyRepository.findPairsByOwnerId(ownerId),
    ]);

    return {
      members: members.map((member) => this.formatMember(member)),
      pairs: pairs.map((pair) => this.formatPair(pair)),
    };
  }

  async addMember(
    ownerId: string,
    data: CreateFamilyMemberDto,
    file: Express.Multer.File | undefined,
    languageCode: string,
  ) {
    this.validatePhoto(file, languageCode);

    /* ***** Limits: 12 at most; more than 1 needs an active subscription ***** */
    const count = await familyRepository.countMembersByOwnerId(ownerId);

    if (count >= MAX_MEMBERS) {
      throw new BadRequestException(this.message(FAMILY_ERROR_MESSAGES.MAX_MEMBERS, languageCode));
    }

    if (count >= FREE_MEMBERS && !(await subscriptionService.hasActiveSubscription(ownerId))) {
      throw new BadRequestException(this.message(FAMILY_ERROR_MESSAGES.FAMILY_LIMIT, languageCode));
    }

    /* ***** Load "me" first: no upload when the owner has no usable photo ***** */
    const context = this.createContext(ownerId, languageCode, []);
    const me = await this.loadFace(context, ME);

    const s3Key = await this.uploadPhoto(ownerId, file!);

    try {
      const image = await this.analyzeUpload(file!, s3Key, languageCode);
      const { score, parts } = await this.runFaceTask(
        () => FaceCompareUtil.compare(me, image),
        languageCode,
      );

      const member = await familyRepository.saveMember({
        ownerId,
        relation: data.relation,
        name: data.name,
        s3Key,
        score,
        parts,
      });

      return this.formatMember(member);
    } catch (error) {
      /* ***** Compensate: clean up the orphaned S3 file ***** */
      await this.safeDeleteFile(s3Key);
      throw error;
    }
  }

  async updateMember(
    ownerId: string,
    memberId: string,
    data: UpdateFamilyMemberDto,
    languageCode: string,
  ) {
    await this.getOwnMember(ownerId, memberId, languageCode);

    const changes = {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.relation !== undefined && { relation: data.relation }),
    };

    if (Object.keys(changes).length) {
      await familyRepository.updateMember(ownerId, memberId, changes);
    }

    return this.formatMember(await this.getOwnMember(ownerId, memberId, languageCode));
  }

  async replaceMemberPhoto(
    ownerId: string,
    memberId: string,
    file: Express.Multer.File | undefined,
    languageCode: string,
  ) {
    this.validatePhoto(file, languageCode);

    const member = await this.getOwnMember(ownerId, memberId, languageCode);
    const members = await familyRepository.findMembersByOwnerId(ownerId);

    const context = this.createContext(ownerId, languageCode, members);
    const me = await this.loadFace(context, ME);

    const s3Key = await this.uploadPhoto(ownerId, file!);

    try {
      const image = await this.analyzeUpload(file!, s3Key, languageCode);
      const { score, parts } = await this.runFaceTask(
        () => FaceCompareUtil.compare(me, image),
        languageCode,
      );

      /* ***** Recompute the saved pairs that involve this member, with the new photo ***** */
      context.members.set(memberId, { id: memberId, s3Key, score, parts });
      context.images.set(memberId, Promise.resolve(image));

      const pairs = await familyRepository.findPairsReferencing(ownerId, memberId);
      const pairUpdates: (PairResult & { id: string })[] = [];

      for (const pair of pairs) {
        const result = await this.computePair(context, pair.a, pair.b, pair.who);
        pairUpdates.push({ id: pair.id, ...result });
      }

      await AppDataSource.transaction(async (manager) => {
        await familyRepository.updateMember(ownerId, memberId, { s3Key, score, parts }, manager);

        for (const { id, ...result } of pairUpdates) {
          await familyRepository.updatePair(id, result, manager);
        }
      });
    } catch (error) {
      /* ***** Compensate: clean up the new S3 file, the old photo stays ***** */
      await this.safeDeleteFile(s3Key);
      throw error;
    }

    await this.safeDeleteFile(member.s3Key);

    return this.formatMember(await this.getOwnMember(ownerId, memberId, languageCode));
  }

  async deleteMember(ownerId: string, memberId: string, languageCode: string) {
    const member = await this.getOwnMember(ownerId, memberId, languageCode);

    await AppDataSource.transaction(async (manager) => {
      await familyRepository.deletePairsReferencing(ownerId, memberId, manager);
      await familyRepository.deleteMember(ownerId, memberId, manager);
    });

    await this.safeDeleteFile(member.s3Key);

    return { ok: true };
  }

  async compare(ownerId: string, data: CompareFamilyDto, languageCode: string) {
    const { a, b } = data;
    const who = data.who ?? null;

    if (a === b || (who && (who === a || who === b))) {
      throw new BadRequestException(
        this.message(FAMILY_ERROR_MESSAGES.INVALID_COMPARE, languageCode),
      );
    }

    /* ***** Every id must be 'me' or one of the owner's members ***** */
    const memberIds = [...new Set([a, b, who].filter((id): id is string => !!id && id !== ME))];
    const members = await familyRepository.findMembersByIds(ownerId, memberIds);

    if (members.length !== memberIds.length) {
      throw new NotFoundException(
        this.message(FAMILY_ERROR_MESSAGES.MEMBER_NOT_FOUND, languageCode),
      );
    }

    /* ***** Reuse an identical saved comparison ***** */
    const existing = await familyRepository.findIdenticalPair(ownerId, a, b, who);
    if (existing) return this.formatPair(existing);

    /* ***** Free: only "me vs someone". Member vs member and "who" need a subscription ***** */
    const needsPremium = who !== null || (a !== ME && b !== ME);

    if (needsPremium && !(await subscriptionService.hasActiveSubscription(ownerId))) {
      throw new BadRequestException(
        this.message(FAMILY_ERROR_MESSAGES.PREMIUM_REQUIRED, languageCode),
      );
    }

    const context = this.createContext(ownerId, languageCode, members);
    const result = await this.computePair(context, a, b, who);

    const pair = await familyRepository.savePair({ ownerId, a, b, who, ...result });

    return this.formatPair(pair);
  }

  async deleteFamily(ownerId: string) {
    await AppDataSource.transaction(async (manager) => {
      await familyRepository.deletePairsByOwnerId(ownerId, manager);
      await familyRepository.deleteMembersByOwnerId(ownerId, manager);
    });

    /* ***** Every family photo of the owner lives under this prefix ***** */
    try {
      await S3Util.deleteFolder(`family/${ownerId}/`);
    } catch (error) {
      console.error('Error deleting family photos:', error);
    }

    return { ok: true };
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS - Face comparison
  // --------------------------------------------------------------------------

  private createContext(
    ownerId: string,
    languageCode: string,
    members: FamilyMember[],
  ): FaceContext {
    return {
      ownerId,
      languageCode,
      members: new Map(members.map((m) => [m.id, m])),
      images: new Map(),
    };
  }

  /* ***** Without who: a vs b. With who: a vs who (score/parts) and b vs who (scoreB/partsB). ***** */
  private async computePair(
    context: FaceContext,
    a: string,
    b: string,
    who: string | null,
  ): Promise<PairResult> {
    if (!who) {
      const { score, parts } = await this.comparePeople(context, a, b);
      return { score, parts, scoreB: null, partsB: null };
    }

    const first = await this.comparePeople(context, a, who);
    const second = await this.comparePeople(context, b, who);

    return { score: first.score, parts: first.parts, scoreB: second.score, partsB: second.parts };
  }

  private async comparePeople(context: FaceContext, x: string, y: string): Promise<FaceComparison> {
    /* ***** "me vs member" is already stored on the member: no extra AWS call ***** */
    const other = x === ME ? y : y === ME ? x : null;
    const stored = other ? context.members.get(other) : undefined;

    if (stored && Array.isArray(stored.parts) && stored.parts.length === 5) {
      return { score: stored.score, parts: stored.parts };
    }

    const [imageX, imageY] = await Promise.all([
      this.loadFace(context, x),
      this.loadFace(context, y),
    ]);

    return this.runFaceTask(() => FaceCompareUtil.compare(imageX, imageY), context.languageCode);
  }

  private async loadFace(context: FaceContext, personId: string): Promise<AnalyzedFaceImage> {
    const cached = context.images.get(personId);
    if (cached) return cached;

    const promise = this.analyzePerson(context, personId);
    context.images.set(personId, promise);

    return promise;
  }

  private async analyzePerson(context: FaceContext, personId: string) {
    const { ownerId, languageCode } = context;

    if (personId === ME) {
      const s3Key = await this.getMyPhotoKey(ownerId);

      if (!s3Key) {
        throw new BadRequestException(
          this.message(FAMILY_ERROR_MESSAGES.PROFILE_PHOTO_REQUIRED, languageCode),
        );
      }

      return this.runFaceTask(
        () => FaceCompareUtil.analyze({ s3Key }),
        languageCode,
        FAMILY_ERROR_MESSAGES.NO_FACE_IN_PROFILE_PHOTO,
      );
    }

    const member = context.members.get(personId);

    if (!member) {
      throw new NotFoundException(
        this.message(FAMILY_ERROR_MESSAGES.MEMBER_NOT_FOUND, languageCode),
      );
    }

    return this.runFaceTask(() => FaceCompareUtil.analyze({ s3Key: member.s3Key }), languageCode);
  }

  private async analyzeUpload(file: Express.Multer.File, s3Key: string, languageCode: string) {
    return this.runFaceTask(
      () => FaceCompareUtil.analyze({ bytes: file.buffer, s3Key }),
      languageCode,
    );
  }

  /* ***** "me" = primary profile photo, falling back to the verified selfie. ***** */
  private async getMyPhotoKey(ownerId: string): Promise<string | null> {
    const { profilePicture, verifiedPicture } =
      await userPhotoService.getProfileAndVerifiedPicturesByUserId(ownerId);

    return profilePicture?.s3Key ?? verifiedPicture?.s3Key ?? null;
  }

  /* ***** Turn face / image errors into localized 400s. ***** */
  private async runFaceTask<T>(
    task: () => Promise<T>,
    languageCode: string,
    noFaceMessage: LocalizedMessage = FAMILY_ERROR_MESSAGES.NO_FACE,
  ): Promise<T> {
    try {
      return await task();
    } catch (error: any) {
      if (error instanceof FaceNotFoundError) {
        throw new BadRequestException(this.message(noFaceMessage, languageCode));
      }

      if (error instanceof FaceImageTooLargeError || error?.name === 'ImageTooLargeException') {
        throw new BadRequestException(
          this.message(FAMILY_ERROR_MESSAGES.PHOTO_TOO_LARGE, languageCode),
        );
      }

      if (IMAGE_ERRORS.includes(error?.name)) {
        throw new BadRequestException(
          this.message(FAMILY_ERROR_MESSAGES.IMAGE_PROCESSING_FAILED, languageCode),
        );
      }

      throw error;
    }
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS - S3
  // --------------------------------------------------------------------------

  private async uploadPhoto(ownerId: string, file: Express.Multer.File): Promise<string> {
    const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
    const key = `family/${ownerId}/${randomUUID()}.${extension}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: ENV.AWS.S3.BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return key;
  }

  private async safeDeleteFile(key: string): Promise<void> {
    try {
      await S3Util.deleteFile(key);
    } catch (error) {
      console.error(`Error deleting family photo ${key}:`, error);
    }
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS - Validation
  // --------------------------------------------------------------------------

  private validatePhoto(file: Express.Multer.File | undefined, languageCode: string): void {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException(
        this.message(FAMILY_ERROR_MESSAGES.PHOTO_REQUIRED, languageCode),
      );
    }
  }

  private async getOwnMember(
    ownerId: string,
    memberId: string,
    languageCode: string,
  ): Promise<FamilyMember> {
    const member = isUUID(memberId)
      ? await familyRepository.findMemberById(ownerId, memberId)
      : null;

    if (!member) {
      throw new NotFoundException(
        this.message(FAMILY_ERROR_MESSAGES.MEMBER_NOT_FOUND, languageCode),
      );
    }

    return member;
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS - Formatting
  // --------------------------------------------------------------------------

  private formatMember(member: FamilyMember) {
    return {
      id: member.id,
      relation: member.relation,
      name: member.name,
      photo: `${ENV.AWS.CLOUDFRONT.URL}/${member.s3Key}`,
      score: member.score,
      parts: member.parts,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }

  private formatPair(pair: FamilyPair) {
    return {
      id: pair.id,
      a: pair.a,
      b: pair.b,
      who: pair.who,
      score: pair.score,
      parts: pair.parts,
      scoreB: pair.scoreB,
      partsB: pair.partsB,
      createdAt: pair.createdAt,
    };
  }

  private message(messages: LocalizedMessage, languageCode: string): string {
    return MessageUtil.getLocalizedMessage(messages, languageCode);
  }
}

export const familyService = new FamilyService();
