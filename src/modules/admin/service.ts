import { AnnouncementDto, PromptDto } from './dto';
import { userService } from '@/modules/user/service';
import { promptService } from '@/modules/prompt/service';
import { announcementQueue } from '@/queues/announcement/announcement.queue';
import { announcementService } from '../annoucement/service';
import { AnnouncementFilters } from '../annoucement/types';
import { reportsService } from '../reports/service';
import { ReportsFilters } from '../reports/types';

class AdminService {
  async getDashboardStats(filter: 'monthly' | 'annually') {
    return userService.getDashboardStats(filter);
  }

  async getUsers(filters: {
    page: number;
    search?: string;
    isVerified?: boolean;
    isSuspended?: boolean;
  }) {
    return userService.getUsers(filters);
  }

  async savePrompt(data: PromptDto) {
    return promptService.save({
      questionEn: data.question,
      questionFr: data.question,
      questionEs: data.question,
      questionAr: data.question,
    });
  }

  async getPrompts(
    languageCode: string,
    filters: {
      page?: number;
      search?: string;
    },
  ) {
    return promptService.getPrompts(languageCode, filters);
  }

  async addAnnouncement(data: AnnouncementDto) {
    await announcementQueue.add('announcement', {
      title: data.title,
      body: data.description,
      scheduledTime: data.scheduledTime,
    });

    return announcementService.save({
      name: data.title,
      description: data.description,
      scheduledTime: new Date(data.scheduledTime),
    });
  }

  async getAnnouncements(filters: AnnouncementFilters) {
    return announcementService.getAll(filters);
  }

  async getReports(filters: ReportsFilters) {
    return reportsService.findAllReports(filters);
  }

  async deletePrompt(promptId: string) {
    return promptService.deletePrompt(promptId);
  }
}

export const adminService = new AdminService();
