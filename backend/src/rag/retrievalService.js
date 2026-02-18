import OpenAI from 'openai';
import { env } from '../config/env.js';
import { embedText } from './embeddingService.js';
import { getPineconeIndex } from './pineconeClient.js';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const retrieveContext = async ({ question, userId }) => {
  const pineconeIndex = getPineconeIndex();
  const qEmbedding = await embedText(question);

  const stage1 = await pineconeIndex.query({
    topK: 2,
    vector: qEmbedding,
    includeMetadata: true,
    filter: {
      type: { $eq: 'description' },
      user_id: { $eq: userId },
    },
  });

  const fileIds = (stage1.matches || [])
    .map((m) => m.metadata?.file_id)
    .filter(Boolean)
    .slice(0, 2);

  if (!fileIds.length) return [];

  const stage2 = await pineconeIndex.query({
    topK: 4,
    vector: qEmbedding,
    includeMetadata: true,
    filter: {
      type: { $eq: 'chunk' },
      user_id: { $eq: userId },
      file_id: { $in: fileIds },
    },
  });

  return (stage2.matches || [])
    .map((m) => m.metadata?.text)
    .filter(Boolean)
    .slice(0, 4);
};

export const answerFromContext = async ({ question, chunks, onToken }) => {
  const prompt = `You are a customer support assistant. Answer ONLY from provided context. If not present, say you do not have enough context.\n\nContext:\n${chunks.join('\n\n---\n\n')}\n\nQuestion: ${question}`;

  const stream = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0.2,
    stream: true,
    messages: [
      { role: 'system', content: 'Use only the context supplied.' },
      { role: 'user', content: prompt },
    ],
  });

  let full = '';
  for await (const part of stream) {
    const token = part.choices?.[0]?.delta?.content || '';
    if (!token) continue;
    full += token;
    if (onToken) onToken(token);
  }

  return full;
};
