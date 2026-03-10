import { IsUUID, IsNotEmpty } from 'class-validator';

export class BlockUserDto {
  @IsUUID('4', { message: 'blockedId must be a valid UUID' })
  @IsNotEmpty({ message: 'blockedId is required' })
  blockedId!: string;
}

export class UnblockUserDto {
  @IsUUID('4', { message: 'blockedId must be a valid UUID' })
  @IsNotEmpty({ message: 'blockedId is required' })
  blockedId!: string;
}
