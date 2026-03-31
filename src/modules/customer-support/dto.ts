import { IsString, IsNotEmpty, MaxLength, MinLength, IsEmail } from 'class-validator';

export class CustomerSupportDTO {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(2000)
  message: string;
}
