import http from 'http';
import { Server } from 'socket.io';
import { app } from './app.js';
import { env } from './config/env.js';
import { setupSocketServer } from './socket/socketServer.js';

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: env.FRONTEND_URL,
    credentials: true,
  },
});

setupSocketServer(io);

httpServer.listen(env.PORT, () => {
  console.log(`API listening on :${env.PORT}`);
});
