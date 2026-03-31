import { Type } from 'class-transformer';
import { IsArray, IsString, ArrayMinSize, ArrayMaxSize, ValidateNested } from 'class-validator';

export class MediaFileDto {
  @IsString()
  fileName: string;

  @IsString()
  conversationId: string;
}

export class GetPresignedUrlsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => MediaFileDto)
  files: MediaFileDto[];
}
