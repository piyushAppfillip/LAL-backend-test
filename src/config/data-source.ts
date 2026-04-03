import dotenv from 'dotenv';
dotenv.config();

import path from 'path';
import { ENV } from './env.config';
import { DataSource } from 'typeorm';
import { Role } from '@/modules/role/model';
import { User } from '@/modules/user/model';
import { Match } from '@/modules/match/model';
import { Prompt } from '@/modules/prompt/model';
import { Interest } from '@/modules/interest/model';
import { Language } from '@/modules/language/model';
import { Reaction } from '@/modules/reaction/model';
import { Message } from '@/modules/chat/message/model';
import { UserPhoto } from '@/modules/user-photo/model';
import { UserPrompt } from '@/modules/user-prompt/model';
import { UserProfile } from '@/modules/user-profile/model';
import { BlockedUser } from '@/modules/blocked-user/model';
import { Announcement } from '@/modules/annoucement/model';
import { RemovedUser } from '@/modules/removed-user/model';
import { Notification } from '@/modules/notification/model';
import { Subscription } from '@/modules/subscription/model';
import { Conversation } from '@/modules/chat/conversation/model';
import { DatingPreference } from '@/modules/dating-preference/model';
import { LifestylePreference } from '@/modules/lifestyle-preference/model';
import { NotificationToken } from '@/modules/user/notification-tokens/model';
import { Report } from '@/modules/reports/model';

const isProd = ENV.APP.ENVIRONMENT === 'production';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: ENV.DATABASE.HOST,
  port: ENV.DATABASE.PORT,
  username: ENV.DATABASE.USERNAME,
  password: ENV.DATABASE.PASSWORD,
  database: ENV.DATABASE.NAME,
  entities: [
    Role,
    User,
    UserPhoto,
    UserProfile,
    Prompt,
    UserPrompt,
    Interest,
    LifestylePreference,
    DatingPreference,
    Language,
    Reaction,
    Match,
    Conversation,
    Message,
    Notification,
    NotificationToken,
    BlockedUser,
    RemovedUser,
    Announcement,
    Report,
    Subscription,
  ],
  poolSize: 20,
  // extra: {
  //   max: 20 /* ***** maximum pool size ***** */,
  //   min: 5 /* ***** minimum pool size ***** */,
  //   idleTimeoutMillis: 30000 /* ***** close idle clients after 30 seconds ***** */,
  //   connectionTimeoutMillis: 2000 /* ***** timeout for acquiring connection ***** */,
  // },

  synchronize: true,
  ssl: {
    rejectUnauthorized: false,
  },
  extra: {
    ssl: false,
  },

  migrations: [path.join(__dirname, isProd ? '../migrations/*.js' : '../../migrations/*.ts')],
  subscribers: [],
});
