import { Announcement } from './model';
import { ILike, Repository } from 'typeorm';
import { AnnouncementStatus } from './enums';
import { AnnouncementFilters } from './types';
import { AppDataSource } from '@/config/data-source';

class AnnouncementRepository {
  private repository: Repository<Announcement>;

  constructor() {
    this.repository = AppDataSource.getRepository(Announcement);
  }

  async save(data: {
    name: string;
    description: string;
    scheduledTime: Date;
  }): Promise<Announcement> {
    const announcement = this.repository.create(data);
    return this.repository.save(announcement);
  }

  async findAll(filters: AnnouncementFilters): Promise<{ data: Announcement[]; total: number }> {
    const limit = 10;
    const page = filters.page ?? 1;
    const offset = (page - 1) * limit;

    const [data, total] = await this.repository.findAndCount({
      where: filters.search
        ? [{ name: ILike(`%${filters.search}%`) }, { description: ILike(`%${filters.search}%`) }]
        : {},
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return { data, total };
  }

  async updateStatus(id: string, status: AnnouncementStatus) {
    return this.repository.update({ id }, { status });
  }

  async deleteById(announcementId: string) {
    return this.repository.delete(announcementId);
  }
}

export const announcementRepository = new AnnouncementRepository();
