import { PrismaClient } from '@prisma/client';

const globalScope = globalThis;

export const prisma = globalScope.__prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalScope.__prisma = prisma;
}
