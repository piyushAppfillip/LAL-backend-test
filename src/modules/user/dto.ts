import { GenderEnum, feetInToCm } from '@/constants';
import { Transform, Type } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
  MaxLength,
  IsDateString,
  IsEnum,
  IsArray,
  IsDefined,
  ArrayNotEmpty,
  MinLength,
  IsOptional,
  IsEmail,
  ValidateIf,
  IsNumber,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';

/* ***** Blank text counts as not given, so optional fields can be sent empty. ***** */
const trimOrUndefined = ({ value }: { value: any }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/* ***** Location is optional: the new app design does not ask for a country. ***** */
class LocationDTO {
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'Country must be a string' })
  @MaxLength(32, { message: 'Country must be at most 32 characters' })
  country?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'City must be a string' })
  @MaxLength(32, { message: 'City must be at most 32 characters' })
  city?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'State must be a string' })
  @MaxLength(32, { message: 'State must be at most 32 characters' })
  state?: string;
}

class ProfileDTO {
  /* ***** Optional (the new design does not ask for it), but checked when given. ***** */
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'Bio must be a string' })
  @MinLength(20, { message: 'Bio must be atleast 20 characters' })
  @MaxLength(500, { message: 'Bio must be at most 500 characters' })
  bio?: string;

  @IsDateString({}, { message: 'Date of Birth must be a valid date string' })
  @IsNotEmpty({ message: 'Date of Birth is required' })
  dateOfBirth!: Date;

  /* ***** Optional (the new design does not ask for it). ***** */
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'Occupation must be a string' })
  @MaxLength(32, { message: 'Occupation must be at most 32 characters' })
  occupation?: string;

  @IsEnum(GenderEnum, { message: `Gender must be one of: ${Object.values(GenderEnum).join(', ')}` })
  @IsNotEmpty({ message: 'Gender is required' })
  gender!: GenderEnum;
}

export class OnboardingDTO {
  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDTO)
  location?: LocationDTO;

  @IsDefined({ message: 'Profile is required' })
  @ValidateNested()
  @Type(() => ProfileDTO)
  profile!: ProfileDTO;

  @IsArray({ message: 'Interests must be an array' })
  @ArrayNotEmpty({ message: 'At least one interest is required' })
  @IsString({ each: true, message: 'Each interest must be a string' })
  @IsNotEmpty({ each: true, message: 'Each interest is required' })
  @Transform(({ value }) => value?.map((v: any) => v?.trim()?.toLowerCase()))
  interests!: string[];
}

export class EditUserDetailsDto {
  @Transform(({ value }) => value?.trim())
  @IsString({ message: 'Full name must be a string' })
  @IsOptional()
  fullName!: string;

  @Transform(({ value }) => value?.trim().toLowerCase())
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email!: string;
}

export class EditEmailDto {
  @Transform(({ value }) => value?.trim().toLowerCase())
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email!: string;

  @IsNumber({}, { message: 'OTP must be a number' })
  @IsNotEmpty({ message: 'OTP is required' })
  @Min(100000, { message: 'OTP must be a 6-digit number' })
  @Max(999999, { message: 'OTP must be a 6-digit number' })
  otp!: number;
}

export class ChangePasswordDto {
  @IsString({ message: 'Old Password must be a string' })
  @IsNotEmpty({ message: 'Old Password is required' })
  oldPassword!: string;

  @IsString({ message: 'New Password must be a string' })
  @IsNotEmpty({ message: 'New Password is required' })
  newPassword!: string;
}

export class NotificationSettingsDto {
  @IsBoolean({ message: 'isProfileViewNotificationEnabled must be a boolean' })
  @IsNotEmpty({ message: 'isProfileViewNotificationEnabled is required' })
  isProfileViewNotificationEnabled!: boolean;

  @IsBoolean({ message: 'isLikeNotificationEnabled must be a boolean' })
  @IsNotEmpty({ message: 'isLikeNotificationEnabled is required' })
  isLikeNotificationEnabled!: boolean;

  @IsBoolean({ message: 'isMatchNotificationEnabled must be a boolean' })
  @IsNotEmpty({ message: 'isMatchNotificationEnabled is required' })
  isMatchNotificationEnabled!: boolean;

  @IsBoolean({ message: 'isMessageNotificationEnabled must be a boolean' })
  @IsNotEmpty({ message: 'isMessageNotificationEnabled is required' })
  isMessageNotificationEnabled!: boolean;

  @IsBoolean({ message: 'isSubscriptionNotificationEnabled must be a boolean' })
  @IsNotEmpty({ message: 'isSubscriptionNotificationEnabled is required' })
  isSubscriptionNotificationEnabled!: boolean;
}

export class DeletePictureDto {
  @IsString({ message: 'imageUrl must be a string' })
  @IsNotEmpty({ message: 'imageUrl is required' })
  imageUrl!: string;
}

export class DeleteProfileDto {
  @IsNumber({}, { message: 'OTP must be a number' })
  @IsNotEmpty({ message: 'OTP is required' })
  @Min(100000, { message: 'OTP must be a 6-digit number' })
  @Max(999999, { message: 'OTP must be a 6-digit number' })
  otp!: number;
}

/* *****  LOCATION  ***** */
export class UpdateLocationDto {
  /* ***** Coordinates come as a pair: when one is given, both are required. ***** */
  @ValidateIf((o) => o.latitude != null || o.longitude != null)
  @IsNumber({}, { message: 'Latitude must be a number' })
  @Min(-90, { message: 'Latitude must be between -90 and 90' })
  @Max(90, { message: 'Latitude must be between -90 and 90' })
  latitude?: number;

  @ValidateIf((o) => o.latitude != null || o.longitude != null)
  @IsNumber({}, { message: 'Longitude must be a number' })
  @Min(-180, { message: 'Longitude must be between -180 and 180' })
  @Max(180, { message: 'Longitude must be between -180 and 180' })
  longitude?: number;

  /* ***** ISO-2 code as sent by the app, stored uppercase. ***** */
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() || undefined : value,
  )
  @IsOptional()
  @IsString({ message: 'Country must be a string' })
  @MaxLength(32, { message: 'Country must be at most 32 characters' })
  country?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'City must be a string' })
  @MaxLength(32, { message: 'City must be at most 32 characters' })
  city?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString({ message: 'State must be a string' })
  @MaxLength(32, { message: 'State must be at most 32 characters' })
  state?: string;
}

/* *****  SIMILAR FACES FILTERS (/user/similar-faces, /lookalike/scan)  ***** */
export type SimilarFacesWhere = 'near' | 'country' | 'world';

export interface SimilarFacesFilters {
  page?: number;
  pageSize?: number;
  minScore?: number;
  interestedIn?: string;
  minAge?: number;
  maxAge?: number;
  minHeightCm?: number;
  maxHeightCm?: number;
  minHeightFt?: number;
  maxHeightFt?: number;
  where?: SimilarFacesWhere;
  km?: number;
  verifiedOnly?: boolean;
  interests?: string[];
  languages?: string[];
}

/* ***** Default radius for where=near when km is not sent. ***** */
export const DEFAULT_NEAR_KM = 50;

const toCommaList = (value: unknown): string[] | undefined => {
  const raw = Array.isArray(value) ? value.join(',') : typeof value === 'string' ? value : '';
  const list = raw
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

  return list.length ? [...new Set(list)] : undefined;
};

/* ***** Parse the similar-faces query (or multipart body) into filters. Every new filter is
 * optional and ignored when missing or invalid, so the old behaviour is unchanged without them. ***** */
export const parseSimilarFacesFilters = (source: Record<string, any>): SimilarFacesFilters => {
  const { page = '1', interestedIn, minAge, maxAge, minHeight, maxHeight, minScore } = source;

  /* ***** Minimum match %, 0-100 (the new design sends 30, 50 or 70). Missing or invalid = 0. ***** */
  const score = Number(minScore);
  const minScoreValue = Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;

  const where = ['near', 'country', 'world'].includes(source.where)
    ? (source.where as SimilarFacesWhere)
    : undefined;

  const km = Number(source.km);
  const kmValue =
    Number.isFinite(km) && source.km !== '' && source.km != null
      ? Math.min(500, Math.max(1, km))
      : undefined;

  return {
    page: Number(page),
    minScore: minScoreValue,
    interestedIn: interestedIn as string | undefined,
    minAge: minAge ? Number(minAge) : undefined,
    maxAge: maxAge ? Number(maxAge) : undefined,
    minHeightCm: minHeight ? feetInToCm(Number(minHeight)) : undefined,
    maxHeightCm: maxHeight ? feetInToCm(Number(maxHeight)) : undefined,
    minHeightFt: minHeight ? Number(minHeight) : undefined,
    maxHeightFt: maxHeight ? Number(maxHeight) : undefined,
    where,
    km: where === 'near' ? (kmValue ?? DEFAULT_NEAR_KM) : undefined,
    verifiedOnly: source.verifiedOnly === 'true' || source.verifiedOnly === true,
    interests: toCommaList(source.interests),
    languages: toCommaList(source.languages),
  };
};
