import { GenderEnum } from '@/constants';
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
