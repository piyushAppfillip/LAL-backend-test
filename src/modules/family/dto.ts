import { Transform } from 'class-transformer';
import {
  Equals,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: any }) => (typeof value === 'string' ? value.trim() : value);

/* ***** Multipart sends 'true' as text; JSON may send a boolean. ***** */
const toConsent = ({ value }: { value: any }) => value === true || value === 'true';

/* ***** 'me' or a family member id (uuid). ***** */
const toPersonId = ({ value }: { value: any }) =>
  typeof value === 'string' ? value.trim().toLowerCase() || undefined : value;

const PERSON_ID = /^(me|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export class CreateFamilyMemberDto {
  @Transform(trim)
  @IsString({ message: 'Relation must be a string' })
  @MinLength(1, { message: 'Relation is required' })
  @MaxLength(20, { message: 'Relation must be at most 20 characters' })
  relation!: string;

  @Transform(trim)
  @IsString({ message: 'Name must be a string' })
  @MinLength(1, { message: 'Name is required' })
  @MaxLength(20, { message: 'Name must be at most 20 characters' })
  name!: string;

  @Transform(toConsent)
  @Equals(true, { message: 'Consent is required' })
  consent!: boolean;
}

export class UpdateFamilyMemberDto {
  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Relation must be a string' })
  @MinLength(1, { message: 'Relation cannot be empty' })
  @MaxLength(20, { message: 'Relation must be at most 20 characters' })
  relation?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Name must be a string' })
  @MinLength(1, { message: 'Name cannot be empty' })
  @MaxLength(20, { message: 'Name must be at most 20 characters' })
  name?: string;
}

export class ReplaceFamilyPhotoDto {
  @Transform(toConsent)
  @Equals(true, { message: 'Consent is required' })
  consent!: boolean;
}

export class CompareFamilyDto {
  @Transform(toPersonId)
  @IsString({ message: 'a must be a string' })
  @IsNotEmpty({ message: 'a is required' })
  @Matches(PERSON_ID, { message: "a must be 'me' or a family member id" })
  a!: string;

  @Transform(toPersonId)
  @IsString({ message: 'b must be a string' })
  @IsNotEmpty({ message: 'b is required' })
  @Matches(PERSON_ID, { message: "b must be 'me' or a family member id" })
  b!: string;

  @IsOptional()
  @Transform(toPersonId)
  @IsString({ message: 'who must be a string' })
  @Matches(PERSON_ID, { message: "who must be 'me' or a family member id" })
  who?: string;
}
