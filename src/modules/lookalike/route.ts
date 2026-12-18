import { Router } from 'express';
import { lookalikeController } from './controller';
import { uploadMemory } from '@/config/multer.config';

const router = Router();

/* *****  SCAN (optional `photo`, kept in memory only: never stored, never indexed)  ***** */
router.post('/scan', uploadMemory.single('photo'), lookalikeController.scan);

/* *****  SCANS  ***** */
router.get('/scans', lookalikeController.listScans);
router.get('/scans/:id', lookalikeController.getScanPage);
router.delete('/scans', lookalikeController.deleteAllScans);
router.delete('/scans/:id', lookalikeController.deleteScan);

export default router;
