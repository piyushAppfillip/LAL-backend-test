import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class FriendPromptDto {
  @IsString({ message: 'question must be a string' })
  @Length(1, 80, { message: 'question must be 1 to 80 characters' })
  question!: string;

  @IsString({ message: 'answer must be a string' })
  @Length(1, 200, { message: 'answer must be 1 to 200 characters' })
  answer!: string;
}

export class FriendPreferencesDto {
  @IsOptional()
  @IsIn(['Everyone', 'Women', 'Men'], { message: 'who must be Everyone, Women or Men' })
  who?: 'Everyone' | 'Women' | 'Men';

  @IsOptional()
  @IsArray({ message: 'age must be [min, max]' })
  @ArrayMinSize(2, { message: 'age must be [min, max]' })
  @ArrayMaxSize(2, { message: 'age must be [min, max]' })
  @IsInt({ each: true, message: 'age values must be integers' })
  @Min(18, { each: true, message: 'age values must be at least 18' })
  @Max(100, { each: true, message: 'age values must be at most 100' })
  age?: [number, number];

  @IsOptional()
  @IsInt({ message: 'km must be an integer' })
  @Min(1, { message: 'km must be at least 1' })
  @Max(20000, { message: 'km must be at most 20000' })
  km?: number;

  @IsOptional()
  @IsIn(['near', 'country', 'world'], { message: 'where must be near, country or world' })
  where?: 'near' | 'country' | 'world';

  @IsOptional()
  @IsBoolean({ message: 'alike must be a boolean' })
  alike?: boolean;

  @IsOptional()
  @IsInt({ message: 'min must be an integer' })
  @Min(0, { message: 'min must be between 0 and 100' })
  @Max(100, { message: 'min must be between 0 and 100' })
  min?: number;

  @IsOptional()
  @IsArray({ message: 'likes must be an array' })
  @ArrayMaxSize(50, { message: 'likes can have at most 50 items' })
  @IsString({ each: true, message: 'likes must be strings' })
  @MaxLength(60, { each: true, message: 'likes items must be at most 60 characters' })
  likes?: string[];

  @IsOptional()
  @IsArray({ message: 'langs must be an array' })
  @ArrayMaxSize(50, { message: 'langs can have at most 50 items' })
  @IsString({ each: true, message: 'langs must be strings' })
  @MaxLength(60, { each: true, message: 'langs items must be at most 60 characters' })
  langs?: string[];

  @IsOptional()
  @IsBoolean({ message: 'verified must be a boolean' })
  verified?: boolean;
}

export class UpdateFriendProfileDto {
  @IsOptional()
  @IsArray({ message: 'todo must be an array' })
  @ArrayMaxSize(5, { message: 'todo can have at most 5 items' })
  @IsString({ each: true, message: 'todo items must be strings' })
  @Length(1, 40, { each: true, message: 'todo items must be 1 to 40 characters' })
  todo?: string[];

  @IsOptional()
  @IsArray({ message: 'prompts must be an array' })
  @ArrayMaxSize(2, { message: 'prompts can have at most 2 items' })
  @ValidateNested({ each: true })
  @Type(() => FriendPromptDto)
  prompts?: FriendPromptDto[];

  @IsOptional()
  @IsBoolean({ message: 'isHidden must be a boolean' })
  isHidden?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => FriendPreferencesDto)
  preferences?: FriendPreferencesDto;
}

export class SayHelloDto {
  @IsUUID('4', { message: 'receiverId must be a valid UUID' })
  @IsNotEmpty({ message: 'receiverId is required' })
  receiverId!: string;

  @IsString({ message: 'message must be a string' })
  @Length(1, 200, { message: 'message must be 1 to 200 characters' })
  message!: string;
}

export class RedeemInviteDto {
  @IsString({ message: 'code must be a string' })
  @Length(4, 20, { message: 'code must be 4 to 20 characters' })
  code!: string;
}
