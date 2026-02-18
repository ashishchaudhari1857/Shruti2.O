import path from 'path';
import fs from 'fs';
import { prisma } from '../lib/prisma.js';
import { ingestPdfFile } from '../rag/ingestionService.js';

export const uploadPdfController = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'PDF required' });

  const userId = req.body.userId;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const pdfFile = await prisma.pdfFile.create({
    data: {
      userId,
      fileName: req.file.originalname,
      storagePath: path.resolve(req.file.path),
      ingestionStatus: 'PENDING',
    },
  });

  res.json({ pdfFile });
};

export const listPdfsController = async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const files = await prisma.pdfFile.findMany({
    where: { userId: String(userId) },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ files });
};

export const triggerIngestionController = async (req, res) => {
  const { pdfFileId, userId } = req.body;
  if (!pdfFileId || !userId) return res.status(400).json({ error: 'pdfFileId and userId required' });

  ingestPdfFile({ pdfFileId, userId }).catch((error) => console.error('Ingestion failed', error));

  res.json({ ok: true });
};

export const ingestionStatusController = async (req, res) => {
  const { pdfFileId } = req.params;

  const file = await prisma.pdfFile.findUnique({ where: { id: pdfFileId } });
  if (!file) return res.status(404).json({ error: 'File not found' });

  res.json({ status: file.ingestionStatus, file });
};

export const getConversationsController = async (_req, res) => {
  const conversations = await prisma.conversation.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { messages: { take: 1, orderBy: { createdAt: 'desc' } } },
  });

  res.json({ conversations });
};
