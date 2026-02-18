import OpenAI from 'openai';
import { env } from '../config/env.js';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const embedText = async (text) => {
  const response = await openai.embeddings.create({
    model: env.OPENAI_EMBED_MODEL,
    input: text,
  });
  return response.data[0].embedding;
};
