import { IsUUID, IsNotEmpty } from 'class-validator';

export class RemoveUserDto {
  @IsUUID('4', { message: 'removedId must be a valid UUID' })
  @IsNotEmpty({ message: 'removedId is required' })
  removedId!: string;
}
