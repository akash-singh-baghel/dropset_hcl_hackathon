/** Minimal Gemini REST client. Returns null when no key is set, which selects template mode. */
export function createGeminiClient({ apiKey, model = 'gemini-2.5-flash', timeoutMs = 10_000 } = {}) {
  if (!apiKey) return null;
  return {
    name: model,
    async generate(prompt) {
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
      if (!res.ok) throw new Error(`LLM request failed with status ${res.status}`);
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('LLM returned no text');
      return text;
    }
  };
}
