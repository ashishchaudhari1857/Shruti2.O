import { z } from 'zod';
import { streamHub } from '../sse/streamHub.js';
import { createConversation, getMessages, listConversations } from '../services/chat.service.js';

const createMessageSchema = z.object({
  conversationId: z.string().uuid().optional(),
  content: z.string().min(1),
});

export const createConversationController = async (req, res) => {
  const conversation = await createConversation(req.auth.sub);
  res.json({ conversation });
};

export const listConversationsController = async (req, res) => {
  const conversations = await listConversations(req.auth.sub);
  res.json({ conversations });
};

export const listMessagesController = async (req, res) => {
  const { conversationId } = req.params;
  const messages = await getMessages(conversationId, req.auth.sub);
  res.json({ messages });
};

export const streamSseController = async (req, res) => {
  const { conversationId } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const unsubscribe = streamHub.subscribe(conversationId, (event) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  });

  req.on('close', () => {
    unsubscribe();
    res.end();
  });
};

export const validateIncomingMessage = (payload) => createMessageSchema.parse(payload);
