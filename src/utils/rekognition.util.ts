import { Readable } from 'stream';
import { ENV } from '@/config/env.config';
import { s3 } from '@/config/aws-s3.config';
import { BadRequestException } from '@/exceptions';
import { MessageUtil } from '@/utils/message.util';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { USER_ERROR_MESSAGES } from '@/modules/user/message';
import { ListFacesCommand } from '@aws-sdk/client-rekognition';
import { AwsRekognitionCache } from '@/cache/aws-rekognition.cache';
import { rekognitionClient } from '@/config/aws-rekognition.config';
import {
  CompareFacesCommand,
  CompareFacesCommandOutput,
  DetectFacesCommand,
  IndexFacesCommand,
  SearchFacesByImageCommand,
} from '@aws-sdk/client-rekognition';

export class RekognitionUtil {
  static async getAllOtherRemainingUsersInCollection(
    userId: string,
    excludeUserIds: string[] = [],
  ) {
    try {
      const allFaces: any[] = [];
      let nextToken: string | undefined;

      do {
        const command = new ListFacesCommand({
          CollectionId: ENV.AWS.REKOGNITION.COLLECTION_ID!,
          MaxResults: 100,
          NextToken: nextToken,
        });

        const response = await rekognitionClient.send(command);

        if (response.Faces) {
          allFaces.push(...response.Faces);
        }

        nextToken = response.NextToken;
      } while (nextToken);

      const excludeSet = new Set([userId, ...excludeUserIds]);

      return allFaces
        .filter((face) => face.ExternalImageId && !excludeSet.has(face.ExternalImageId))
        .map((face) => ({
          userId: face.ExternalImageId,
          faceId: face.FaceId,
          confidence: face.Confidence,
        }));
    } catch (err) {
      console.log('Error listing faces:', err);
      throw err;
    }
  }

  static async searchUsersWithSimilarFaces(userId: string, key: string) {
    return AwsRekognitionCache.getOrFetch(userId, async () => this.fetchSimilarFaces(userId, key));
  }

  static async detectFace(image: Buffer | string) {
    const imageBuffer = await this.normalizeImageToBuffer(image);

    const detectCommand = new DetectFacesCommand({
      Image: { Bytes: imageBuffer },
      Attributes: ['ALL'],
    });

    return rekognitionClient.send(detectCommand);
  }

  static async compareFace(
    {
      userId,
      sourceImageKey,
      verificationImageBuffer,
    }: { userId: string; sourceImageKey: string; verificationImageBuffer: Buffer },
    languageCode: string,
  ): Promise<CompareFacesCommandOutput> {
    const sourceImageBuffer = await this.s3ObjectToBuffer(sourceImageKey);

    const command = new CompareFacesCommand({
      SourceImage: { Bytes: sourceImageBuffer },
      TargetImage: { Bytes: verificationImageBuffer },
      SimilarityThreshold: 90,
      QualityFilter: 'HIGH',
    });

    const response = await rekognitionClient.send(command);

    if (!response.FaceMatches || response.FaceMatches.length === 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_VERIFICATION_FAILED, languageCode),
      );
    }

    await this.indexFacesFromBuffer(userId, verificationImageBuffer, languageCode);

    return response;
  }

  /* ***** Search the collection with an uploaded photo (lookalike "photo" scan). Read only:
   * the photo is NOT indexed and NOT stored. Results are not cached (each photo is different).
   * Faces of `excludeUserId` are left out, one entry per user (best similarity), sorted desc. ***** */
  static async searchFacesByImageBuffer(imageBuffer: Buffer, excludeUserId?: string) {
    const command = new SearchFacesByImageCommand({
      CollectionId: ENV.AWS.REKOGNITION.COLLECTION_ID!,
      Image: { Bytes: imageBuffer },
      MaxFaces: 4096,
      /* ***** 0 on purpose: the minimum match (minScore) is applied by the caller. ***** */
      FaceMatchThreshold: 0,
    });

    const response = await rekognitionClient.send(command);

    const bestByUser = new Map<
      string,
      { userId: string; faceId?: string; similarity: number; confidence?: number }
    >();

    for (const match of response.FaceMatches ?? []) {
      const matchUserId = match.Face?.ExternalImageId;
      if (!matchUserId || matchUserId === excludeUserId) continue;

      const similarity = match.Similarity ?? 0;
      const existing = bestByUser.get(matchUserId);

      if (!existing || existing.similarity < similarity) {
        bestByUser.set(matchUserId, {
          userId: matchUserId,
          faceId: match.Face?.FaceId,
          similarity,
          confidence: match.Face?.Confidence,
        });
      }
    }

    return [...bestByUser.values()].sort((a, b) => b.similarity - a.similarity);
  }

  /* ***** Download an S3 object as bytes (e.g. to send to Rekognition). ***** */
  static async getS3ObjectBuffer(key: string): Promise<Buffer> {
    return this.s3ObjectToBuffer(key);
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS
  // --------------------------------------------------------------------------

  private static async s3ObjectToBuffer(key: string): Promise<Buffer> {
    const { Body } = await s3.send(
      new GetObjectCommand({ Bucket: ENV.AWS.S3.BUCKET_NAME!, Key: key }),
    );

    if (Body instanceof Readable) {
      const chunks: Buffer[] = [];
      for await (const chunk of Body) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    } else if (Body instanceof Uint8Array) {
      return Buffer.from(Body);
    } else if (Buffer.isBuffer(Body)) {
      return Body;
    } else {
      throw new Error('Unsupported S3 object Body type');
    }
  }

  private static async normalizeImageToBuffer(image: Buffer | string): Promise<Buffer> {
    if (Buffer.isBuffer(image)) {
      return image;
    }

    if (typeof image === 'string') {
      return this.s3ObjectToBuffer(image);
    }

    throw new Error('Invalid image input: expected Buffer or S3 key');
  }

  private static async indexFacesFromBuffer(
    userId: string,
    imageBuffer: Buffer,
    languageCode: string,
  ) {
    try {
      const command = new IndexFacesCommand({
        CollectionId: ENV.AWS.REKOGNITION.COLLECTION_ID!,
        Image: {
          Bytes: imageBuffer,
        },
        ExternalImageId: userId,
        DetectionAttributes: ['DEFAULT'],
        MaxFaces: 1,
        QualityFilter: 'HIGH',
      });

      const response = await rekognitionClient.send(command);

      if (!response.FaceRecords || response.FaceRecords.length === 0) {
        throw new Error(
          MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NO_FACE_DETECTED, languageCode),
        );
      }

      return response.FaceRecords;
    } catch (err: any) {
      throw err;
    }
  }

  private static async fetchSimilarFaces(userId: string, key: string) {
    try {
      const imageBuffer = await this.s3ObjectToBuffer(key);
      const maxFaces = 4096;

      const command = new SearchFacesByImageCommand({
        CollectionId: ENV.AWS.REKOGNITION.COLLECTION_ID!,
        Image: {
          Bytes: imageBuffer,
        },
        MaxFaces: maxFaces,
        /* ***** 0 on purpose: this result is cached and shared by every minimum level. The user's
         * minimum match (minScore) is applied in userService.getUsersWithSimilarFaces. ***** */
        FaceMatchThreshold: 0,
      });

      const response = await rekognitionClient.send(command);

      /* ***** Results are already sorted by similarity in descending order by AWS Rekognition ***** */
      return (
        response.FaceMatches?.filter(
          (match: any) => match.Face?.ExternalImageId && match.Face.ExternalImageId !== userId,
        )?.map((match: any) => ({
          userId: match.Face?.ExternalImageId,
          faceId: match.Face?.FaceId,
          similarity: match.Similarity,
          confidence: match.Face?.Confidence,
        })) || []
      );
    } catch (err) {
      console.log('Error searching face by image:', err);
      throw err;
    }
  }
}
