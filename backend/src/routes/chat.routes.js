import { Router } from 'express';
import {
  createConversationController,
  listConversationsController,
  listMessagesController,
  streamSseController,
} from '../controllers/chat.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('user'));

router.post('/conversations', createConversationController);
router.get('/conversations', listConversationsController);
router.get('/conversations/:conversationId/messages', listMessagesController);
router.get('/conversations/:conversationId/stream', streamSseController);

export default router;
