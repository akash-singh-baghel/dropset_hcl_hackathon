// Two interchangeable embedders. Chunks store the embedder name, so a query is only ever
// compared with chunks made by the same one.
const STOPWORDS = new Set('a an and are as at be by for from in is it its of on or the this that to with must not'.split(' '));
const DIM = 256;

function hashToken(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) h = Math.imul(h ^ token.charCodeAt(i), 16777619);
  return (h >>> 0) % DIM;
}

/** Deterministic bag-of-words vectors. No download, used by the tests and as the offline fallback. */
export const hashEmbedder = {
  name: 'hash-bow-256',
  async embed(text) {
    const v = new Array(DIM).fill(0);
    for (const t of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
      if (!STOPWORDS.has(t)) v[hashToken(t)] += 1;
    }
    return normalise(v);
  }
};

let pipePromise;
/** all-MiniLM-L6-v2 run locally with @xenova/transformers (about 90 MB, downloaded on first use). */
export const transformersEmbedder = {
  name: 'xenova-all-MiniLM-L6-v2',
  async embed(text) {
    pipePromise ??= import('@xenova/transformers').then(({ pipeline }) =>
      pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')
    );
    const pipe = await pipePromise;
    const out = await pipe(text, { pooling: 'mean', normalize: true });
    return Array.from(out.data);
  }
};

/** Tries the real model once; if it cannot load (offline, blocked), falls back with a warning. */
export async function defaultEmbedder() {
  try {
    await transformersEmbedder.embed('warm up');
    return transformersEmbedder;
  } catch (err) {
    console.warn(`[rag] embedding model unavailable (${err.message}); using ${hashEmbedder.name}`);
    return hashEmbedder;
  }
}

function normalise(v) {
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}

export const cosine = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
