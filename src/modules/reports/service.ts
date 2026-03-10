import { ReportsFilters } from './types';
import { reportsRepository } from './repo';

class ReportsService {
  async findAllReports(filters: ReportsFilters) {
    return reportsRepository.findAll(filters);
  }
}

export const reportsService = new ReportsService();
