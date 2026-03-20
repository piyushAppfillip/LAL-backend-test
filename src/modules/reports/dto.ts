import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateReportDto {
  @IsUUID()
  @IsNotEmpty()
  reportedId: string;

  @IsString({ message: 'Reason must be a string' })
  @IsNotEmpty({ message: 'Reason is required' })
  reason: string;

  @IsString({ message: 'Description must be a string' })
  @IsNotEmpty({ message: 'Description is required' })
  description: string;
}
