import { HeaderUtil } from '@/utils';
import { adminService } from './service';
import { Request, Response } from 'express';

class AdminController {
  async getDashboardStats(req: Request, res: Response) {
    try {
      const filter = (req.query.occupationUsage as 'monthly' | 'annually') || 'annually';

      const result = await adminService.getDashboardStats(filter);

      res.status(200).json({
        message: 'Dashboard stats retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getUsers(req: Request, res: Response) {
    try {
      const { page = '1', isVerified, isSuspended, search } = req.query;

      const filters = {
        page: Number(page),
        isVerified: isVerified === 'true',
        isSuspended: isSuspended === 'true',
        search: search ? String(search) : undefined,
      };

      const result = await adminService.getUsers(filters);

      res.status(200).json({
        message: 'List of all users retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async suspendUser(req: Request, res: Response) {
    try {
      await adminService.suspendUser(req.params.userId as string);

      res.status(200).json({
        message: `User with id ${req.params.userId} has been suspended`,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async unsuspendUser(req: Request, res: Response) {
    try {
      await adminService.unsuspendUser(req.params.userId as string, req.params.reportId as string);

      res.status(200).json({
        message: `User with id ${req.params.userId} has been unsuspended`,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async addAnnouncement(req: Request, res: Response) {
    try {
      const result = await adminService.addAnnouncement(req.body);

      res.status(200).json({
        message: 'Announcement has been added successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getAnnouncements(req: Request, res: Response) {
    try {
      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: typeof search === 'string' ? search : undefined,
      };

      const result = await adminService.getAnnouncements(filters);

      res.status(200).json({
        message: 'List of all announcements retrieved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async savePrompt(req: Request, res: Response) {
    try {
      const result = await adminService.savePrompt(req.body);

      res.status(200).json({
        message: 'Prompt has been saved successfully',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getPrompts(req: Request, res: Response) {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: search as string | undefined,
      };

      const result = await adminService.getPrompts(languageCode, filters);

      res.status(200).json({
        message: 'List of all prompts',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async updatePrompt(req: Request, res: Response) {
    try {
      await adminService.updatePrompt(req.params.id as string, req.body);

      res.status(200).json({
        message: 'Prompt has been updated successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getReports(req: Request, res: Response) {
    try {
      const { page = '1', search } = req.query;

      const filters = {
        page: Number(page),
        search: search as string | undefined,
      };

      const result = await adminService.getReports(filters);

      res.status(200).json({
        message: 'List of all reports',
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deletePrompt(req: Request, res: Response) {
    try {
      await adminService.deletePrompt(req.params.id as string);

      res.status(200).json({
        message: 'Prompt has been deleted successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deleteAnnouncement(req: Request, res: Response) {
    try {
      await adminService.deleteAnnouncement(req.params.id as string);

      res.status(200).json({
        message: 'Announcement has been deleted successfully',
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const adminController = new AdminController();
