import { ReportsFilters } from './types';
import { reportsRepository } from './repo';
import { EntityManager } from 'typeorm';
import { BadRequestException } from '@/exceptions';
import { MessageUtil } from '@/utils';
import { REPORT_USER_ERROR_MESSAGES } from './message';

class ReportsService {
  async createReport(
    data: {
      reporterId: string;
      reportedId: string;
      reason: string;
      description: string;
      media: string[];
    },
    languageCode: string,
  ) {
    const { reporterId, reportedId, reason, description, media } = data;

    if (!media || media.length === 0)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          REPORT_USER_ERROR_MESSAGES.NO_IMAGES_UPLOADED,
          languageCode,
        ),
      );

    if (reporterId === reportedId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          REPORT_USER_ERROR_MESSAGES.CANNOT_REPORT_YOURSELF,
          languageCode,
        ),
      );
    }

    const existing = await reportsRepository.findByReporterIdAndReportedId(reporterId, reportedId);
    if (existing) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(REPORT_USER_ERROR_MESSAGES.ALREADY_REPORTED, languageCode),
      );
    }

    return reportsRepository.save({ reporterId, reportedId, reason, description, media });
  }

  async findAllReports(filters: ReportsFilters) {
    return reportsRepository.findAll(filters);
  }

  async deleteReport(reportId: string, manager: EntityManager) {
    return reportsRepository.deleteById(reportId, manager);
  }
}

export const reportsService = new ReportsService();
