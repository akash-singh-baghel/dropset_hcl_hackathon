import { PolicyChunk } from '../models/index.js';
import { cosine } from './embed.js';

/**
 * Ranks a scheme's policy chunks against a query by cosine similarity.
 * Brute force on purpose: a few hundred chunks do not need a vector index.
 */
export async function retrieve(embedder, schemeId, query, k = 2) {
  const chunks = await PolicyChunk.find({ schemeId, embedder: embedder.name }).lean();
  const q = await embedder.embed(query);
  return chunks
    .map((c) => ({ clauseId: c.clauseId, text: c.text, score: cosine(q, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
