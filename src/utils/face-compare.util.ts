import { ENV } from '@/config/env.config';
import { RekognitionUtil } from '@/utils/rekognition.util';
import { rekognitionClient } from '@/config/aws-rekognition.config';
import {
  BoundingBox,
  CompareFacesCommand,
  CompareFacesMatch,
  DetectFacesCommand,
  FaceDetail,
  Image,
  Landmark,
} from '@aws-sdk/client-rekognition';

/* *****
 * Face comparison for private photos (Family). Uses CompareFaces + DetectFaces only:
 * nothing here ever calls IndexFaces, so these photos never enter the Rekognition collection.
 *
 * - score (overall): CompareFaces(A, B, SimilarityThreshold 0), best FaceMatches[].Similarity.
 * - parts: an ESTIMATE per feature (order = FACE_PARTS). DetectFaces landmarks of both faces are
 *   normalized (origin = midpoint of the eyes, scale = inter-eye distance, rotated so the eyes are
 *   horizontal); per feature the mean distance d between matching landmarks gives
 *   geom = clamp(round(100 * exp(-d / scale)), 0, 100), then part = round(0.5 * geom + 0.5 * score)
 *   so the parts stay consistent with the overall score. Identical faces give 100.
 *   It is not a biometric measure: head pose, expression and photo quality all move it.
 * ***** */

export const FACE_PARTS = ['Eyes', 'Smile', 'Nose', 'Face shape', 'Eyebrows'] as const;

/* ***** Landmarks compared for each part (same order as FACE_PARTS). eyeLeft / eyeRight are the
 * normalization reference (always at (-0.5, 0) and (0.5, 0)), so Eyes uses pupils and corners. ***** */
const PART_LANDMARKS: string[][] = [
  [
    'leftPupil',
    'rightPupil',
    'leftEyeLeft',
    'leftEyeRight',
    'leftEyeUp',
    'leftEyeDown',
    'rightEyeLeft',
    'rightEyeRight',
    'rightEyeUp',
    'rightEyeDown',
  ],
  ['mouthLeft', 'mouthRight', 'mouthUp', 'mouthDown'],
  ['nose', 'noseLeft', 'noseRight'],
  ['chinBottom', 'midJawlineLeft', 'midJawlineRight', 'upperJawlineLeft', 'upperJawlineRight'],
  [
    'leftEyeBrowLeft',
    'leftEyeBrowRight',
    'leftEyeBrowUp',
    'rightEyeBrowLeft',
    'rightEyeBrowRight',
    'rightEyeBrowUp',
  ],
];

/* ***** Distance scale per part, in inter-eye distances. Features that naturally vary more between
 * people (jaw, mouth) get a larger scale, so a typical unrelated pair lands around 30-50 before the
 * blend with the overall score: Eyes 0.06, Smile 0.12, Nose 0.09, Face shape 0.16, Eyebrows 0.10. ***** */
export const PART_DISTANCE_SCALES = [0.06, 0.12, 0.09, 0.16, 0.1];

/* ***** Weight of the landmark geometry in each part; the rest is the overall CompareFaces score. ***** */
export const PART_GEOMETRY_WEIGHT = 0.5;

/* ***** Rekognition accepts image bytes up to 5 MB; larger images must be read from S3. ***** */
const MAX_REKOGNITION_BYTES = 5 * 1024 * 1024;

export class FaceNotFoundError extends Error {
  constructor() {
    super('No face detected in the image');
    this.name = 'FaceNotFoundError';
  }
}

export class FaceImageTooLargeError extends Error {
  constructor() {
    super('Image is too large for face analysis');
    this.name = 'FaceImageTooLargeError';
  }
}

export interface AnalyzedFaceImage {
  image: Image;
  width: number;
  height: number;
  faces: FaceDetail[];
}

export interface FaceComparison {
  score: number;
  parts: number[];
}

type Point = { x: number; y: number };

export class FaceCompareUtil {
  /* ***** Load an image (bytes and/or S3 key) and detect its faces. Throws FaceNotFoundError. ***** */
  static async analyze({
    bytes,
    s3Key,
  }: {
    bytes?: Buffer;
    s3Key?: string;
  }): Promise<AnalyzedFaceImage> {
    const buffer = bytes ?? (s3Key ? await RekognitionUtil.getS3ObjectBuffer(s3Key) : undefined);

    if (!buffer) throw new Error('Face image requires bytes or an S3 key');

    const image = this.toRekognitionImage(buffer, s3Key);
    const size = this.getImageSize(buffer) ?? { width: 1, height: 1 };

    const response = await rekognitionClient.send(
      new DetectFacesCommand({ Image: image, Attributes: ['ALL'] }),
    );

    const faces = (response.FaceDetails ?? []).filter((face) => face.BoundingBox);

    if (faces.length === 0) throw new FaceNotFoundError();

    return { image, width: size.width, height: size.height, faces };
  }

  /* ***** Compare two analyzed images: overall score + per-part estimate (see header). ***** */
  static async compare(a: AnalyzedFaceImage, b: AnalyzedFaceImage): Promise<FaceComparison> {
    const response = await rekognitionClient.send(
      new CompareFacesCommand({
        SourceImage: a.image,
        TargetImage: b.image,
        SimilarityThreshold: 0,
      }),
    );

    const bestMatch = (response.FaceMatches ?? []).reduce<CompareFacesMatch | undefined>(
      (best, match) => ((match.Similarity ?? 0) > (best?.Similarity ?? -1) ? match : best),
      undefined,
    );

    const overall = this.clamp(Math.round(bestMatch?.Similarity ?? 0));

    /* ***** Use the faces CompareFaces actually compared (largest in A, best match in B). ***** */
    const faceA = this.pickFace(a.faces, response.SourceImageFace?.BoundingBox);
    const faceB = this.pickFace(b.faces, bestMatch?.Face?.BoundingBox);

    const pointsA = this.normalizeLandmarks(faceA, a.width, a.height);
    const pointsB = this.normalizeLandmarks(faceB, b.width, b.height);

    const parts = PART_LANDMARKS.map((names, index) => {
      const geometry =
        pointsA && pointsB
          ? this.geometrySimilarity(pointsA, pointsB, names, PART_DISTANCE_SCALES[index])
          : null;

      if (geometry === null) return overall;

      return this.clamp(
        Math.round(PART_GEOMETRY_WEIGHT * geometry + (1 - PART_GEOMETRY_WEIGHT) * overall),
      );
    });

    return { score: overall, parts };
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS
  // --------------------------------------------------------------------------

  private static toRekognitionImage(bytes: Buffer, s3Key?: string): Image {
    if (bytes.length <= MAX_REKOGNITION_BYTES) return { Bytes: bytes };

    /* ***** Rekognition can only read S3 objects from a bucket in its own region. ***** */
    if (s3Key && ENV.AWS.S3.REGION === ENV.AWS.REKOGNITION.REGION) {
      return { S3Object: { Bucket: ENV.AWS.S3.BUCKET_NAME, Name: s3Key } };
    }

    throw new FaceImageTooLargeError();
  }

  /* ***** Face whose bounding box is closest to `box` (largest face when no box is given). ***** */
  private static pickFace(faces: FaceDetail[], box?: BoundingBox): FaceDetail {
    const center = (b?: BoundingBox) => ({
      x: (b?.Left ?? 0) + (b?.Width ?? 0) / 2,
      y: (b?.Top ?? 0) + (b?.Height ?? 0) / 2,
    });
    const area = (b?: BoundingBox) => (b?.Width ?? 0) * (b?.Height ?? 0);

    if (!box) {
      return faces.reduce((best, face) =>
        area(face.BoundingBox) > area(best.BoundingBox) ? face : best,
      );
    }

    const target = center(box);
    const distance = (face: FaceDetail) => {
      const c = center(face.BoundingBox);
      return Math.hypot(c.x - target.x, c.y - target.y);
    };

    return faces.reduce((best, face) => (distance(face) < distance(best) ? face : best));
  }

  /* ***** Landmarks in pixel space, translated to the eye midpoint, rotated so the eyes are
   * horizontal and scaled by the inter-eye distance. Null when the eyes are missing. ***** */
  private static normalizeLandmarks(
    face: FaceDetail,
    width: number,
    height: number,
  ): Map<string, Point> | null {
    const raw = new Map<string, Point>();

    for (const landmark of face.Landmarks ?? ([] as Landmark[])) {
      if (!landmark.Type || landmark.X == null || landmark.Y == null) continue;
      raw.set(landmark.Type, { x: landmark.X * width, y: landmark.Y * height });
    }

    const eyeLeft = raw.get('eyeLeft');
    const eyeRight = raw.get('eyeRight');

    if (!eyeLeft || !eyeRight) return null;

    const dx = eyeRight.x - eyeLeft.x;
    const dy = eyeRight.y - eyeLeft.y;
    const eyeDistance = Math.hypot(dx, dy);

    if (eyeDistance === 0) return null;

    const origin = { x: (eyeLeft.x + eyeRight.x) / 2, y: (eyeLeft.y + eyeRight.y) / 2 };
    const cos = Math.cos(-Math.atan2(dy, dx));
    const sin = Math.sin(-Math.atan2(dy, dx));

    const normalized = new Map<string, Point>();

    for (const [type, point] of raw) {
      const x = point.x - origin.x;
      const y = point.y - origin.y;
      normalized.set(type, {
        x: (x * cos - y * sin) / eyeDistance,
        y: (x * sin + y * cos) / eyeDistance,
      });
    }

    return normalized;
  }

  /* ***** 0-100 from the mean distance of the landmarks both faces have; null if none. ***** */
  private static geometrySimilarity(
    a: Map<string, Point>,
    b: Map<string, Point>,
    names: string[],
    scale: number,
  ): number | null {
    let total = 0;
    let count = 0;

    for (const name of names) {
      const pa = a.get(name);
      const pb = b.get(name);
      if (!pa || !pb) continue;

      total += Math.hypot(pa.x - pb.x, pa.y - pb.y);
      count++;
    }

    if (count === 0) return null;

    return this.clamp(Math.round(100 * Math.exp(-total / count / scale)));
  }

  private static clamp(value: number): number {
    return Math.min(100, Math.max(0, value));
  }

  /* ***** Pixel size of a JPEG / PNG (as Rekognition sees it: EXIF orientations 5-8 swap width and
   * height). Landmarks are ratios of width / height, so this keeps the geometry undistorted. ***** */
  private static getImageSize(buffer: Buffer): { width: number; height: number } | null {
    try {
      /* ***** PNG: IHDR ***** */
      if (buffer.length >= 24 && buffer.readUInt32BE(0) === 0x89504e47) {
        return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
      }

      /* ***** JPEG: walk the markers to SOFn, remembering the EXIF orientation ***** */
      if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;

      let offset = 2;
      let orientation = 1;

      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) return null;

        const marker = buffer[offset + 1];

        if (marker === 0xff) {
          offset++;
          continue;
        }

        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }

        const length = buffer.readUInt16BE(offset + 2);

        if (marker === 0xe1) {
          orientation = this.readExifOrientation(buffer, offset + 4, length - 2) ?? orientation;
        }

        const isStartOfFrame =
          marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

        if (isStartOfFrame) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);

          if (!width || !height) return null;

          return orientation >= 5 && orientation <= 8
            ? { width: height, height: width }
            : { width, height };
        }

        offset += 2 + length;
      }

      return null;
    } catch {
      return null;
    }
  }

  private static readExifOrientation(buffer: Buffer, start: number, length: number) {
    const end = Math.min(buffer.length, start + length);

    if (start + 14 > end || buffer.toString('ascii', start, start + 4) !== 'Exif') return null;

    const tiff = start + 6;
    const littleEndian = buffer.toString('ascii', tiff, tiff + 2) === 'II';
    const read16 = (at: number) =>
      littleEndian ? buffer.readUInt16LE(at) : buffer.readUInt16BE(at);
    const read32 = (at: number) =>
      littleEndian ? buffer.readUInt32LE(at) : buffer.readUInt32BE(at);

    const ifd = tiff + read32(tiff + 4);
    if (ifd + 2 > end) return null;

    const entries = read16(ifd);

    for (let i = 0; i < entries; i++) {
      const entry = ifd + 2 + i * 12;
      if (entry + 12 > end) return null;
      if (read16(entry) === 0x0112) return read16(entry + 8);
    }

    return null;
  }
}
