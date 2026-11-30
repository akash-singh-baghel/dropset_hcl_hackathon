import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SCHEMES } from '../rules/engine.js';
import { hashEmbedder } from '../rag/embed.js';
import { retrieve } from '../rag/retrieve.js';
import { parsePolicy } from '../rag/ingest.js';
import { RULES_FOR_CODES } from './ragRules.js';
import { startDb } from './helpers.js';

let stop;
beforeAll(async () => { stop = await startDb(); });
afterAll(async () => { await stop(); });

describe('policy retrieval', () => {
  for (const scheme of SCHEMES) {
    for (const [code, rule] of Object.entries(RULES_FOR_CODES(scheme))) {
      it(`${scheme.id}: ${code} retrieves its clause ${scheme.clauses[code]} first`, async () => {
        const [top] = await retrieve(hashEmbedder, scheme.id, `${code} ${rule}`, 1);
        expect(top.clauseId).toBe(scheme.clauses[code]);
      });
    }
  }

  it('never returns chunks from another scheme', async () => {
    const hits = await retrieve(hashEmbedder, 'merit-scholarship', 'income limit', 10);
    expect(hits.every((h) => h.clauseId.startsWith('MSC-'))).toBe(true);
  });
});

describe('policy parsing', () => {
  it('reads the same clauses from LF and CRLF (Windows) files', () => {
    const lf = '# Title\n[ABC-1] First clause.\n[ABC-2] Second clause.\n';
    const crlf = lf.replace(/\n/g, '\r\n');
    const expected = [
      { schemeId: 's', clauseId: 'ABC-1', text: 'First clause.' },
      { schemeId: 's', clauseId: 'ABC-2', text: 'Second clause.' }
    ];
    expect(parsePolicy('s', lf)).toEqual(expected);
    expect(parsePolicy('s', crlf)).toEqual(expected);
  });
});
