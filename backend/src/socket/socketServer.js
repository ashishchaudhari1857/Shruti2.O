import { verifyJwt } from '../lib/jwt.js';
import { processIncomingMessage } from '../services/chat.service.js';

export const setupSocketServer = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Missing token'));

    const payload = verifyJwt(token);
    if (!payload) return next(new Error('Invalid token'));

    socket.auth = payload;
    next();
  });

  io.on('connection', (socket) => {
    socket.on('conversation:join', ({ conversationId }) => {
      socket.join(conversationId);
    });

    socket.on('chat:send', async ({ conversationId, content }) => {
      try {
        socket.join(conversationId);
        await processIncomingMessage({
          conversationId,
          userId: socket.auth.sub,
          content,
        });
        socket.emit('chat:accepted', { conversationId });
      } catch (error) {
        socket.emit('chat:error', { message: error.message });
      }
    });
  });
};
