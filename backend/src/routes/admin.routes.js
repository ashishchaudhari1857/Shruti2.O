import { Router } from 'express';
import multer from 'multer';
import {
  getConversationsController,
  ingestionStatusController,
  listPdfsController,
  triggerIngestionController,
  uploadPdfController,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const upload = multer({ dest: 'uploads/' });
const router = Router();

router.use(requireAuth, requireRole('admin'));

router.post('/pdf/upload', upload.single('pdf'), uploadPdfController);
router.get('/pdf/list', listPdfsController);
router.post('/pdf/ingest', triggerIngestionController);
router.get('/pdf/:pdfFileId/status', ingestionStatusController);
router.get('/conversations', getConversationsController);

export default router;
