import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { Variant } from './enums';

export class SaveLikeDto {
  @IsNotEmpty({ message: 'reactionReceiverId is required' })
  @IsUUID('4', { message: 'reactionReceiverId must be a valid UUID' })
  reactionReceiverId!: string;

  @IsNotEmpty({ message: 'matchScore is required' })
  @IsNumber({}, { message: 'matchScore must be a number' })
  matchScore!: number;

  @IsOptional()
  variant!: Variant;
}

export class SaveDislikeDto {
  @IsUUID('4', { message: 'reacionReceiverId must be a valid UUID' })
  @IsNotEmpty({ message: 'reacionReceiverId is required' })
  reactionReceiverId!: string;

  @IsNotEmpty({ message: 'matchScore is required' })
  @IsNumber({}, { message: 'matchScore must be a number' })
  matchScore!: number;
}
