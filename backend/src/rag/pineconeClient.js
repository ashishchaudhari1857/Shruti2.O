import { Pinecone } from '@pinecone-database/pinecone';
import { env } from '../config/env.js';

let pc;

export const getPineconeIndex = () => {
  if (!pc) {
    pc = new Pinecone({ apiKey: env.PINECONE_API_KEY });
  }
  return pc.index(env.PINECONE_INDEX).namespace(env.PINECONE_NAMESPACE);
};
