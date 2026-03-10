import { IsDateString, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class PromptDto {
  @IsString({ message: 'question must be a string' })
  @IsNotEmpty({ message: 'question is required' })
  @MinLength(10, { message: 'Bio must be atleast 10 characters' })
  @MaxLength(150, { message: 'Bio must be at most 150 characters' })
  question!: string;
}

export class AnnouncementDto {
  @IsString({ message: 'title must be a string' })
  @IsNotEmpty({ message: 'title is required' })
  @MinLength(10, { message: 'Title must be atleast 10 characters' })
  @MaxLength(50, { message: 'Title must be at most 50 characters' })
  title!: string;

  @IsString({ message: 'description must be a string' })
  @IsNotEmpty({ message: 'description is required' })
  @MinLength(10, { message: 'Description must be atleast 10 characters' })
  @MaxLength(150, { message: 'Description must be at most 150 characters' })
  description!: string;

  @IsDateString({}, { message: 'scheduledTime must be a valid ISO 8601 date string' })
  @IsNotEmpty({ message: 'scheduledTime is required' })
  scheduledTime!: string;
}
