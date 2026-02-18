import fs from 'fs/promises';
import pdf from 'pdf-parse';
import OpenAI from 'openai';
import { TokenTextSplitter } from '@langchain/textsplitters';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { embedText } from './embeddingService.js';
import { getPineconeIndex } from './pineconeClient.js';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

const summariseWithTopics = async (seedText) => {
  const prompt = `Given this document excerpt, return strict JSON with keys summary (string) and topics (array of strings). Excerpt:\n${seedText}`;

  const response = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0,
    messages: [
      { role: 'system', content: 'Return valid JSON only.' },
      { role: 'user', content: prompt },
    ],
  });

  const content = response.choices[0]?.message?.content || '{}';
  const parsed = JSON.parse(content);
  return {
    summary: parsed.summary || 'No summary',
    topics: Array.isArray(parsed.topics) ? parsed.topics : [],
  };
};

export const ingestPdfFile = async ({ pdfFileId, userId }) => {
  const file = await prisma.pdfFile.findUnique({ where: { id: pdfFileId } });
  if (!file || file.userId !== userId) throw new Error('File not found');

  await prisma.pdfFile.update({
    where: { id: pdfFileId },
    data: { ingestionStatus: 'PROCESSING' },
  });

  try {
    const buffer = await fs.readFile(file.storagePath);
    const parsedPdf = await pdf(buffer);
    const fullText = parsedPdf.text || '';
    const head = fullText.slice(0, 1500);

    const { summary, topics } = await summariseWithTopics(head);

    const pineconeIndex = getPineconeIndex();

    const descriptionEmbedding = await embedText(summary);
    await pineconeIndex.upsert([
      {
        id: `desc:${pdfFileId}`,
        values: descriptionEmbedding,
        metadata: {
          type: 'description',
          file_id: pdfFileId,
          file_name: file.fileName,
          summary,
          topics,
          user_id: userId,
          doc_type: 'pdf',
        },
      },
    ]);

    const splitter = new TokenTextSplitter({ chunkSize: 500, chunkOverlap: 100 });
    const docs = await splitter.splitText(fullText);

    const vectors = [];
    for (let idx = 0; idx < docs.length; idx += 1) {
      const text = docs[idx];
      const embedding = await embedText(text);
      vectors.push({
        id: `chunk:${pdfFileId}:${idx}`,
        values: embedding,
        metadata: {
          type: 'chunk',
          file_id: pdfFileId,
          file_name: file.fileName,
          chunk_index: idx,
          user_id: userId,
          doc_type: 'pdf',
          text,
        },
      });
    }

    const batchSize = 50;
    for (let i = 0; i < vectors.length; i += batchSize) {
      await pineconeIndex.upsert(vectors.slice(i, i + batchSize));
    }

    await prisma.pdfFile.update({
      where: { id: pdfFileId },
      data: {
        ingestionStatus: 'READY',
        summary,
        topicsJson: JSON.stringify(topics),
      },
    });

    return { chunks: vectors.length };
  } catch (error) {
    await prisma.pdfFile.update({
      where: { id: pdfFileId },
      data: { ingestionStatus: 'FAILED' },
    });
    throw error;
  }
};
