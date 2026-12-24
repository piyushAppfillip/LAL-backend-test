import { IsString, IsNotEmpty, MaxLength, MinLength, IsEmail, IsOptional } from 'class-validator';

/* ***** name and email may be left out by a signed-in app: they come from the account. ***** */
export class CustomerSupportDTO {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  topic?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(2000)
  message: string;
}

export class SupportReplyDTO {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(4000)
  message: string;
}
