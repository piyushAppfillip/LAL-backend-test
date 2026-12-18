export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export type FriendRequestBox = 'in' | 'out';

export interface FriendPrompt {
  question: string;
  answer: string;
}

export interface FriendPreferences {
  who?: 'Everyone' | 'Women' | 'Men';
  age?: [number, number];
  km?: number;
  where?: 'near' | 'country' | 'world';
  alike?: boolean;
  min?: number;
  likes?: string[];
  langs?: string[];
  verified?: boolean;
}

export interface FriendFeedQuery {
  userId: string;
  page: number;
  gender: string | null;
  minAge: number | null;
  maxAge: number | null;
  where: 'near' | 'country' | 'world' | null;
  km: number | null;
  likes: string[] | null;
  langs: string[] | null;
  verifiedOnly: boolean;
  /* ***** Ordered similar-face ids (look-alike mode only), else null ***** */
  alikeIds: string[] | null;
}

export interface PagedFilters {
  page?: number;
}
