import { matchRepository } from './repo';
import { DeepPartial, EntityManager } from 'typeorm';

class MatchService {
  async createMatch(data: { user1Id: string; user2Id: string }, manager: EntityManager) {
    return matchRepository.saveMatch(
      {
        user1: { id: data.user1Id } as DeepPartial<any>,
        user2: { id: data.user2Id } as DeepPartial<any>,
      },
      manager,
    );
  }

  async deleteMatch(user1Id: string, user2Id: string, manager: EntityManager) {
    return matchRepository.deleteMatchByUserId(
      {
        user1Id: user1Id,
        user2Id: user2Id,
      },
      manager,
    );
  }

  async getMatchByUserIds(user1Id: string, user2Id: string) {
    return matchRepository.findMatchByUserIds(user1Id, user2Id);
  }

  async getMatchesByUserId(userId: string) {
    const matches = await matchRepository.findMatchesByUserId(userId);

    return matches.map((match) => ({
      id: match.id,
      user1Id: match.user1?.id,
      user2Id: match.user2?.id,
      matchedAt: match.matchedAt,
    }));
  }
}

export const matchService = new MatchService();
