import { IsNotEmpty, IsString } from 'class-validator';

export class TranslateDto {
  @IsString({ message: 'Text must be a string' })
  @IsNotEmpty({ message: 'Text is required' })
  text: string;
}
