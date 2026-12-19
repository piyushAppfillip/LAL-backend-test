import { Router } from 'express';
import { lookalikeController } from './controller';
import { uploadMemory } from '@/config/multer.config';

const router = Router();

/* *****  SCAN (optional `photo`, kept in memory only: never stored, never indexed)  ***** */
router.post('/scan', uploadMemory.single('photo'), lookalikeController.scan);

/* *****  Where the eyes, nose, mouth and jaw are, so the app can draw on the face. Nothing is stored.
 * With `photo`: that picture. With ?memberId: a relative of mine. Otherwise my main photo.  ***** */
router.post('/face-points', uploadMemory.single('photo'), lookalikeController.facePoints);

/* *****  SCANS  ***** */
router.get('/scans', lookalikeController.listScans);
router.get('/scans/:id', lookalikeController.getScanPage);
router.delete('/scans', lookalikeController.deleteAllScans);
router.delete('/scans/:id', lookalikeController.deleteScan);

export default router;
