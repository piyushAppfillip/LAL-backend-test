import { EntityManager, IsNull, Repository } from 'typeorm';
import { FamilyMember, FamilyPair } from './model';
import { AppDataSource } from '@/config/data-source';

class FamilyRepository {
  private members: Repository<FamilyMember>;
  private pairs: Repository<FamilyPair>;

  constructor() {
    this.members = AppDataSource.getRepository(FamilyMember);
    this.pairs = AppDataSource.getRepository(FamilyPair);
  }

  /* ***** MEMBERS ***** */

  async findMembersByOwnerId(ownerId: string): Promise<FamilyMember[]> {
    return this.members.find({ where: { ownerId }, order: { createdAt: 'ASC' } });
  }

  async findMemberById(ownerId: string, memberId: string): Promise<FamilyMember | null> {
    return this.members.findOne({ where: { id: memberId, ownerId } });
  }

  async findMembersByIds(ownerId: string, memberIds: string[]): Promise<FamilyMember[]> {
    if (memberIds.length === 0) return [];

    return this.members
      .createQueryBuilder('fm')
      .where('fm.owner_id = :ownerId', { ownerId })
      .andWhere('fm.id IN (:...memberIds)', { memberIds })
      .getMany();
  }

  async countMembersByOwnerId(ownerId: string): Promise<number> {
    return this.members.count({ where: { ownerId } });
  }

  async saveMember(data: Partial<FamilyMember>, manager?: EntityManager): Promise<FamilyMember> {
    const repo = manager ? manager.getRepository(FamilyMember) : this.members;
    return repo.save(repo.create(data));
  }

  async updateMember(
    ownerId: string,
    memberId: string,
    data: Partial<Pick<FamilyMember, 'name' | 'relation' | 's3Key' | 'score' | 'parts'>>,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyMember) : this.members;
    await repo.update({ id: memberId, ownerId }, data);
  }

  async deleteMember(ownerId: string, memberId: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyMember) : this.members;
    await repo.delete({ id: memberId, ownerId });
  }

  async deleteMembersByOwnerId(ownerId: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyMember) : this.members;
    await repo.delete({ ownerId });
  }

  /* ***** PAIRS ***** */

  async findPairsByOwnerId(ownerId: string): Promise<FamilyPair[]> {
    return this.pairs.find({ where: { ownerId }, order: { createdAt: 'DESC' } });
  }

  /* ***** Same comparison already saved: exact a / b / who, or a / b swapped when there is no who. ***** */
  async findIdenticalPair(
    ownerId: string,
    a: string,
    b: string,
    who: string | null,
  ): Promise<FamilyPair | null> {
    if (who) {
      return this.pairs.findOne({ where: { ownerId, a, b, who } });
    }

    return this.pairs.findOne({
      where: [
        { ownerId, a, b, who: IsNull() },
        { ownerId, a: b, b: a, who: IsNull() },
      ],
    });
  }

  async findPairsReferencing(ownerId: string, personId: string): Promise<FamilyPair[]> {
    return this.pairs
      .createQueryBuilder('fp')
      .where('fp.owner_id = :ownerId', { ownerId })
      .andWhere('(fp.a = :personId OR fp.b = :personId OR fp.who = :personId)', { personId })
      .getMany();
  }

  async savePair(data: Partial<FamilyPair>, manager?: EntityManager): Promise<FamilyPair> {
    const repo = manager ? manager.getRepository(FamilyPair) : this.pairs;
    return repo.save(repo.create(data));
  }

  async updatePair(
    pairId: string,
    data: Partial<Pick<FamilyPair, 'score' | 'parts' | 'scoreB' | 'partsB'>>,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyPair) : this.pairs;
    await repo.update({ id: pairId }, data);
  }

  async deletePairsReferencing(
    ownerId: string,
    personId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyPair) : this.pairs;

    await repo
      .createQueryBuilder()
      .delete()
      .from(FamilyPair)
      .where('owner_id = :ownerId', { ownerId })
      .andWhere('(a = :personId OR b = :personId OR who = :personId)', { personId })
      .execute();
  }

  async deletePairsByOwnerId(ownerId: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(FamilyPair) : this.pairs;
    await repo.delete({ ownerId });
  }
}

export const familyRepository = new FamilyRepository();
