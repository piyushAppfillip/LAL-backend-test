import { Repository } from 'typeorm';
import { Reports } from './model';
import { AppDataSource } from '@/config/data-source';
import { ReportsFilters } from './types';

class ReportsRepository {
  private repository: Repository<Reports>;

  constructor() {
    this.repository = AppDataSource.getRepository(Reports);
  }

  async save(
    reporterId: string,
    reportedId: string,
    reason: string,
    mediaUrl?: string,
  ): Promise<Reports> {
    const report = this.repository.create({
      reporterId: { id: reporterId },
      reportedId: { id: reportedId },
      reason,
      mediaUrl: mediaUrl ?? null,
    });

    return this.repository.save(report);
  }

  async findAll(filters: ReportsFilters) {
    const limit = 10;
    const { page, search } = filters;

    const qb = this.repository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.reporterId', 'reporter')
      .leftJoinAndSelect('report.reportedId', 'reported')
      .orderBy('report.reported_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      qb.where(
        `reporter.full_name ILIKE :search
      OR reported.full_name ILIKE :search
      OR report.reason ILIKE :search`,
        { search: `%${search}%` },
      );
    }

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByReporterId(reporterId: string): Promise<Reports[]> {
    return this.repository.find({
      where: { reporterId: { id: reporterId } },
      relations: ['reporterId', 'reportedId'],
      order: { reportedAt: 'DESC' },
    });
  }

  async findByReportedId(reportedId: string): Promise<Reports[]> {
    return this.repository.find({
      where: { reportedId: { id: reportedId } },
      relations: ['reporterId', 'reportedId'],
      order: { reportedAt: 'DESC' },
    });
  }

  async findByReporterIdAndReportedId(
    reporterId: string,
    reportedId: string,
  ): Promise<Reports | null> {
    return this.repository.findOne({
      where: {
        reporterId: { id: reporterId },
        reportedId: { id: reportedId },
      },
      relations: ['reporterId', 'reportedId'],
    });
  }
}

export const reportsRepository = new ReportsRepository();
