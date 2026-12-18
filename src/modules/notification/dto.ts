import { ArrayMaxSize, IsArray, IsOptional, IsUUID } from 'class-validator';

/* ***** POST /notification/read — no ids = mark all as read ***** */
export class MarkNotificationsReadDTO {
  @IsOptional()
  @IsArray({ message: 'Ids must be an array' })
  @ArrayMaxSize(100, { message: 'At most 100 ids at a time' })
  @IsUUID('4', { each: true, message: 'Each id must be a valid UUID' })
  ids?: string[];
}
