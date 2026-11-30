import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { defaultEmbedder } from './rag/embed.js';
import { createGeminiClient } from './rag/llm.js';
import { PolicyChunk } from './models/index.js';

const port = Number(process.env.PORT ?? 3000);
await mongoose.connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017/schemecheck');

const embedder = await defaultEmbedder();
if (!(await PolicyChunk.exists({ embedder: embedder.name }))) {
  console.warn(`No policy chunks for ${embedder.name}. Run "npm run ingest" so explanations can cite the policy.`);
}
const llm = createGeminiClient({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL });
console.log(llm ? `AI mode: ${llm.name}` : 'Template mode (no GEMINI_API_KEY)');

createApp({ embedder, llm }).listen(port, () => console.log(`API on http://localhost:${port}`));
