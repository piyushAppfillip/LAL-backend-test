import { isUUID } from 'class-validator';
import { DetectFacesCommandOutput } from '@aws-sdk/client-rekognition';
import { CacheUtil, MessageUtil, RekognitionUtil } from '@/utils';
import { lookalikeRepository } from './repo';
import { FaceScan, FaceScanKind, FaceScanResult } from './model';
import { LOOKALIKE_ERROR_MESSAGES } from './message';
import { userService } from '@/modules/user/service';
import { familyRepository } from '@/modules/family/repo';
import { userPhotoService } from '@/modules/user-photo/service';
import { SimilarFacesFilters } from '@/modules/user/dto';
import { BadRequestException, NotFoundException } from '@/exceptions';

const PAGE_SIZE = 10;
/* ***** How many people a scan keeps (best first) for its later pages. ***** */
const STORED_RESULTS = 50;

type Match = { userId: string; similarity: number };

class LookalikeService {
  /* ***** Without a photo: my verified selfie (cached search, kind 'self'). With a photo:
   * SearchFacesByImage on its bytes (not indexed, not stored, kind 'photo'). Same SQL filtering
   * as /user/similar-faces. Saves a face_scans row and returns its first page. ***** */
  async scan(
    userId: string,
    file: Express.Multer.File | undefined,
    filters: SimilarFacesFilters,
    languageCode: string,
  ) {
    const kind: FaceScanKind = file ? 'photo' : 'self';
    const matches = file
      ? await this.searchWithPhoto(userId, file, languageCode)
      : await this.searchWithSelfie(userId, languageCode);

    /* ***** Minimum match first, on the whole search, like the feed ***** */
    const minScore = filters.minScore ?? 0;
    const candidates = matches.filter((m) => m.userId && m.similarity >= minScore);

    /* ***** One query for the 50 best people that pass the filters (COUNT OVER = all of them) ***** */
    const rows = await userService.findSimilarUsersFromMatches(
      userId,
      candidates,
      { ...filters, page: 1, pageSize: STORED_RESULTS },
      languageCode,
    );

    const similarityById = new Map(candidates.map((m) => [m.userId, m.similarity]));
    const results: FaceScanResult[] = rows.map((row: any) => ({
      userId: row.userId,
      score: similarityById.get(row.userId) ?? 0,
    }));

    const best = results[0];

    const scan = await lookalikeRepository.save({
      userId,
      kind,
      results,
      matchCount: rows.length ? Number(rows[0].totalCount) : 0,
      bestScore: best ? Math.round(best.score) : 0,
      bestUserId: best?.userId ?? null,
    });

    const data = rows
      .slice(0, PAGE_SIZE)
      .map((row: any) => userService.formatSimilarUser(row, candidates));

    return {
      scanId: scan.id,
      kind: scan.kind,
      matchCount: scan.matchCount,
      data,
      pagination: this.buildPagination(1, results.length),
    };
  }

  /* ***** Face box and landmarks (all 0 to 1 of the upright picture), or null without a face. ***** */
  async facePoints(
    userId: string,
    file: Express.Multer.File | undefined,
    memberId: string | undefined,
    languageCode: string,
  ) {
    if (file) {
      try {
        return this.toFacePoints(await RekognitionUtil.detectFace(file.buffer));
      } catch (error: any) {
        if (['InvalidImageFormatException', 'ImageTooLargeException'].includes(error?.name)) {
          throw new BadRequestException(
            MessageUtil.getLocalizedMessage(
              LOOKALIKE_ERROR_MESSAGES.IMAGE_PROCESSING_FAILED,
              languageCode,
            ),
          );
        }
        throw error;
      }
    }

    let s3Key: string | undefined;
    if (memberId) {
      s3Key = isUUID(memberId)
        ? (await familyRepository.findMemberById(userId, memberId))?.s3Key
        : undefined;
    } else {
      s3Key = (await userPhotoService.getProfilePictureByUserId(userId))?.s3Key;
    }

    if (!s3Key) return null;

    /* ***** A photo never changes under its key, so one detection is enough ***** */
    return CacheUtil.getOrFetch(
      `face-points:${s3Key}`,
      async () => this.toFacePoints(await RekognitionUtil.detectFace(s3Key!)),
      7 * 24 * 3600,
    );
  }

  /* ***** Another page of a saved scan, re-filtered (blocks, removals, suspensions, reactions and
   * any filters sent again). ***** */
  async getScanPage(
    userId: string,
    scanId: string,
    filters: SimilarFacesFilters,
    languageCode: string,
  ) {
    const scan = await this.getOwnScan(userId, scanId, languageCode);
    const page = filters.page && filters.page > 0 ? filters.page : 1;

    const matches: Match[] = (scan.results ?? []).map((r) => ({
      userId: r.userId,
      similarity: r.score,
    }));

    const rows = await userService.findSimilarUsersFromMatches(
      userId,
      matches,
      { ...filters, page, pageSize: PAGE_SIZE },
      languageCode,
    );

    const total = rows.length ? Number(rows[0].totalCount) : 0;

    return {
      scanId: scan.id,
      kind: scan.kind,
      matchCount: scan.matchCount,
      data: rows.map((row: any) => userService.formatSimilarUser(row, matches)),
      pagination: this.buildPagination(page, total),
    };
  }

  async listScans(userId: string, filters: { page?: number }) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const rows = await lookalikeRepository.findScansWithBestUser(userId, page, PAGE_SIZE);
    const total = rows.length ? Number(rows[0].totalCount) : 0;

    return {
      data: rows.map((row: any) => ({
        id: row.id,
        kind: row.kind,
        matchCount: row.matchCount,
        bestScore: row.bestScore,
        bestUser: row.bestUserId
          ? { id: row.bestUserId, fullName: row.bestUserFullName, photo: row.bestUserPhoto }
          : null,
        createdAt: row.createdAt,
      })),
      pagination: this.buildPagination(page, total),
    };
  }

  async deleteScan(userId: string, scanId: string, languageCode: string) {
    await this.getOwnScan(userId, scanId, languageCode);
    await lookalikeRepository.delete(userId, scanId);

    return { ok: true };
  }

  async deleteAllScans(userId: string) {
    await lookalikeRepository.deleteAll(userId);

    return { ok: true };
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS
  // --------------------------------------------------------------------------

  private toFacePoints(response: DetectFacesCommandOutput) {
    /* ***** Faces come largest first ***** */
    const face = response.FaceDetails?.[0];
    if (!face?.BoundingBox || !face.Landmarks) return null;

    const { Left = 0, Top = 0, Width = 0, Height = 0 } = face.BoundingBox;

    return {
      box: { x: Left, y: Top, w: Width, h: Height },
      points: Object.fromEntries(face.Landmarks.map((l) => [l.Type, [l.X ?? 0, l.Y ?? 0]])),
    };
  }

  private async searchWithSelfie(userId: string, languageCode: string): Promise<Match[]> {
    const user = await userService.getUserAndVerifiedPictureById(userId);

    if (!user || !user.hasVerifiedPicture || !user.verifiedPicture) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          LOOKALIKE_ERROR_MESSAGES.VERIFIED_PHOTO_REQUIRED,
          languageCode,
        ),
      );
    }

    const matches = await RekognitionUtil.searchUsersWithSimilarFaces(
      userId,
      user.verifiedPicture.s3Key,
    );

    return matches
      .filter((m: any) => !!m.userId)
      .map((m: any) => ({ userId: m.userId as string, similarity: m.similarity ?? 0 }));
  }

  private async searchWithPhoto(
    userId: string,
    file: Express.Multer.File,
    languageCode: string,
  ): Promise<Match[]> {
    try {
      const matches = await RekognitionUtil.searchFacesByImageBuffer(file.buffer, userId);
      return matches.map((m) => ({ userId: m.userId, similarity: m.similarity }));
    } catch (error: any) {
      /* ***** "There are no faces in the image" comes back as InvalidParameterException ***** */
      if (error?.name === 'InvalidParameterException') {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(LOOKALIKE_ERROR_MESSAGES.NO_FACE, languageCode),
        );
      }

      if (['InvalidImageFormatException', 'ImageTooLargeException'].includes(error?.name)) {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(
            LOOKALIKE_ERROR_MESSAGES.IMAGE_PROCESSING_FAILED,
            languageCode,
          ),
        );
      }

      throw error;
    }
  }

  private async getOwnScan(
    userId: string,
    scanId: string,
    languageCode: string,
  ): Promise<FaceScan> {
    const scan = isUUID(scanId) ? await lookalikeRepository.findById(userId, scanId) : null;

    if (!scan) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(LOOKALIKE_ERROR_MESSAGES.SCAN_NOT_FOUND, languageCode),
      );
    }

    return scan;
  }

  private buildPagination(page: number, total: number) {
    const totalPages = Math.ceil(total / PAGE_SIZE);

    return {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
  }
}

export const lookalikeService = new LookalikeService();
