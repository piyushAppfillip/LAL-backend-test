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

class LocationDTO {
  @Transform(({ value }) => value?.trim())
  @IsString({ message: 'Country must be a string' })
  @IsNotEmpty({ message: 'Country is required' })
  country!: string;

  @Transform(({ value }) => value?.trim())
  city!: string;

  @Transform(({ value }) => value?.trim())
  state!: string;
}

class ProfileDTO {
  @Transform(({ value }) => value?.trim())
  @IsString({ message: 'Bio must be a string' })
  @IsNotEmpty({ message: 'Bio is required' })
  @MinLength(20, { message: 'Bio must be atleast 20 characters' })
  @MaxLength(500, { message: 'Bio must be at most 500 characters' })
  bio!: string;

  @IsDateString({}, { message: 'Date of Birth must be a valid date string' })
  @IsNotEmpty({ message: 'Date of Birth is required' })
  dateOfBirth!: Date;

  @Transform(({ value }) => value?.trim())
  @IsString({ message: 'Occupation must be a string' })
  @IsNotEmpty({ message: 'Occupation is required' })
  occupation!: string;

  @IsEnum(GenderEnum, { message: `Gender must be one of: ${Object.values(GenderEnum).join(', ')}` })
  @IsNotEmpty({ message: 'Gender is required' })
  gender!: GenderEnum;
}

export class OnboardingDTO {
  @IsDefined({ message: 'Location is required' })
  @ValidateNested()
  @Type(() => LocationDTO)
  location!: LocationDTO;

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
