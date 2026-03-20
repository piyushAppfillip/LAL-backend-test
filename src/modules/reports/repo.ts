import { Report } from './model';
import { ReportsFilters } from './types';
import { ENV } from '@/config/env.config';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { AppDataSource } from '@/config/data-source';

class ReportsRepository {
  private repository: Repository<Report>;

  constructor() {
    this.repository = AppDataSource.getRepository(Report);
  }

  async save(data: {
    reporterId: string;
    reportedId: string;
    reason: string;
    description: string;
    media: string[];
  }): Promise<Report> {
    const report = this.repository.create({
      reporter: { id: data.reporterId as DeepPartial<any> },
      reported: { id: data.reportedId as DeepPartial<any> },
      reason: data.reason,
      description: data.description,
      media: data.media || [],
    });

    return this.repository.save(report);
  }

  async findAll(filters: ReportsFilters) {
    const limit = 10;
    const { page, search } = filters;
    const offset = (page - 1) * limit;

    const params: any[] = [ENV.AWS.CLOUDFRONT.URL, `%${search ?? ''}%`, limit, offset];

    const query = `
    SELECT
      COUNT(*) OVER() AS "totalCount",

      report.id,
      report.reason,
      report.description,
      COALESCE(
      (
        SELECT jsonb_agg($1 || '/' || media_key)
        FROM jsonb_array_elements_text(report.media) AS media_key
      ),
      '[]'::jsonb
)                    AS "media",
      report.reported_at   AS "reportedAt",

      jsonb_build_object(
        'id',       reporter.id,
        'fullName', reporter.full_name,
        'image',    $1 || '/' || rp.s3_key
      ) AS reporter,

      jsonb_build_object(
        'id',       reported.id,
        'fullName', reported.full_name,
        'image',    $1 || '/' || dp.s3_key
      ) AS reported

    FROM reports report
    INNER JOIN users reporter ON reporter.id = report.reporter_id
    INNER JOIN users reported ON reported.id = report.reported_id
    LEFT JOIN user_photos rp ON rp.user_id = reporter.id AND rp.is_primary = true
    LEFT JOIN user_photos dp ON dp.user_id = reported.id AND dp.is_primary = true

    WHERE reported.is_suspended = false
    AND (
      $2 = '%'
      OR reporter.full_name ILIKE $2
      OR reported.full_name ILIKE $2
      OR report.reason      ILIKE $2
    )

    ORDER BY report.reported_at DESC
    LIMIT $3 OFFSET $4
  `;

    const rows = await AppDataSource.query(query, params);

    const total = rows.length > 0 ? parseInt(rows[0].totalCount, 10) : 0;
    const totalPages = Math.ceil(total / limit);

    return {
      data: rows.map(({ totalCount, ...rest }: { totalCount: string; [key: string]: any }) => rest),
      pagination: {
        page,
        pageSize: limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async findByReporterId(reporterId: string): Promise<Report[]> {
    return this.repository.find({
      where: { reporter: { id: reporterId } },
      relations: ['reporter', 'reported'],
      order: { reportedAt: 'DESC' },
    });
  }

  async findByReportedId(reportedId: string): Promise<Report[]> {
    return this.repository.find({
      where: { reported: { id: reportedId } },
      relations: ['reporter', 'reported'],
      order: { reportedAt: 'DESC' },
    });
  }

  async findByReporterIdAndReportedId(
    reporterId: string,
    reportedId: string,
  ): Promise<Report | null> {
    return this.repository.findOne({
      where: {
        reporter: { id: reporterId },
        reported: { id: reportedId },
      },
      relations: ['reporter', 'reported'],
    });
  }

  async deleteById(reportId: string, manager: EntityManager) {
    return manager.delete(Report, { id: reportId });
  }
}

export const reportsRepository = new ReportsRepository();
