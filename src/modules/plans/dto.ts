import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  IsNumber,
} from 'class-validator';
import { PLAN_TODOS } from './types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreatePlanDto {
  @Transform(trim)
  @IsString({ message: 'title must be a string' })
  @Length(1, 40, { message: 'title must be 1 to 40 characters' })
  title!: string;

  @IsIn(PLAN_TODOS as unknown as string[], {
    message: `todo must be one of: ${PLAN_TODOS.join(', ')}`,
  })
  todo!: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'kind must be a string' })
  @MaxLength(30, { message: 'kind must be at most 30 characters' })
  kind?: string;

  @IsNotEmpty({ message: 'startsAt is required' })
  @IsISO8601({ strict: true }, { message: 'startsAt must be an ISO 8601 date' })
  startsAt!: string;

  @Transform(trim)
  @IsString({ message: 'spot must be a string' })
  @Length(1, 60, { message: 'spot must be 1 to 60 characters' })
  spot!: string;

  @IsInt({ message: 'size must be an integer' })
  @Min(2, { message: 'size must be between 2 and 12' })
  @Max(12, { message: 'size must be between 2 and 12' })
  size!: number;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'text must be a string' })
  @MaxLength(140, { message: 'text must be at most 140 characters' })
  text?: string;

  /* ***** Optional map pin for the meeting place. Without it, the host's own location is used. ***** */
  @IsOptional()
  @IsNumber({}, { message: 'lat must be a number' })
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @IsNumber({}, { message: 'lng must be a number' })
  @Min(-180)
  @Max(180)
  lng?: number;
}

export class SendPlanMessageDto {
  @Transform(trim)
  @IsString({ message: 'text must be a string' })
  @Length(1, 500, { message: 'text must be 1 to 500 characters' })
  text!: string;
}
