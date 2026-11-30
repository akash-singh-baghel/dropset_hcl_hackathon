const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Minimal Gemini REST client. Returns null when no key is set, which selects template mode. */
export function createGeminiClient({ apiKey, model = 'gemini-3.8-flash', timeoutMs = 10_000, retries = 2 } = {}) {
  if (!apiKey) return null;

  async function once(prompt) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        }),
        signal: AbortSignal.timeout(timeoutMs)
      }
    );
    if (!res.ok) {
      const err = new Error(`LLM request failed with status ${res.status}`);
      err.retryable = RETRYABLE.has(res.status);
      throw err;
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('LLM returned no text');
    return text;
  }

  return {
    name: model,
    // Busy or slow responses are common on shared model capacity, so retry a couple of times before giving up.
    async generate(prompt) {
      for (let attempt = 0; ; attempt++) {
        try {
          return await once(prompt);
        } catch (err) {
          const retryable = err.retryable ?? err.name === 'TimeoutError';
          if (!retryable || attempt >= retries) throw err;
          await sleep(700 * (attempt + 1));
        }
      }
    }
  };
}
