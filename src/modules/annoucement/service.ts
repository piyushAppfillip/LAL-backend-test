import { AnnouncementStatus } from './enums';
import { Announcement } from './model';
import { announcementRepository } from './repo';
import { AnnouncementFilters } from './types';

class AnnouncementService {
  async save(data: {
    id: string;
    name: string;
    description: string;
    scheduledTime: Date;
  }): Promise<Announcement> {
    return announcementRepository.save(data);
  }

  async getAll(filters: AnnouncementFilters) {
    const { data, total } = await announcementRepository.findAll(filters);

    const page = filters.page ?? 1;
    const pageSize = 10;
    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      pagination: {
        page,
        pageSize: 10,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async updateStatus(id: string, status: AnnouncementStatus) {
    console.log(id);
    return announcementRepository.updateStatus(id, status);
  }

  async deleteAnnouncement(announcementId: string) {
    return announcementRepository.deleteById(announcementId);
  }
}

export const announcementService = new AnnouncementService();
