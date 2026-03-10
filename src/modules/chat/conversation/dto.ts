import { IsUUID, IsNotEmpty } from 'class-validator';

export class CreateConversationDto {
  @IsUUID('4', { message: 'recipientId must be a valid UUID' })
  @IsNotEmpty({ message: 'recipientId cannot be empty' })
  recipientId!: string;
}
