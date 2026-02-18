import { prisma } from '../lib/prisma.js';
import { retrieveContext, answerFromContext } from '../rag/retrievalService.js';
import { streamHub } from '../sse/streamHub.js';

export const createConversation = async (userId) => {
  return prisma.conversation.create({ data: { userId } });
};

export const listConversations = async (userId) => {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      messages: {
        take: 1,
        orderBy: { createdAt: 'desc' },
      },
    },
  });
};

export const getMessages = async (conversationId, userId) => {
  return prisma.message.findMany({
    where: { conversationId, userId },
    orderBy: { createdAt: 'asc' },
  });
};

export const processIncomingMessage = async ({ conversationId, userId, content }) => {
  const convo = await prisma.conversation.findFirst({ where: { id: conversationId, userId } });
  if (!convo) throw new Error('Conversation not found');

  await prisma.message.create({
    data: { conversationId, userId, role: 'user', content },
  });

  streamHub.publish(conversationId, { type: 'start' });

  const chunks = await retrieveContext({ question: content, userId });

  const answer = await answerFromContext({
    question: content,
    chunks,
    onToken: (token) => streamHub.publish(conversationId, { type: 'token', token }),
  });

  await prisma.message.create({
    data: { conversationId, userId, role: 'assistant', content: answer },
  });

  streamHub.publish(conversationId, { type: 'end' });

  return { answer };
};
