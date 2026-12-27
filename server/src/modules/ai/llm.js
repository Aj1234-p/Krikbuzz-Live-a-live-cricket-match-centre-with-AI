// One small adapter for any OpenAI-compatible provider (Groq, OpenRouter, Gemini's compat endpoint...).
// Swapping provider = changing three environment variables, no code change.
function createLlm({ apiKey, baseUrl, model }) {
  async function complete({ system, user, maxTokens = 80, temperature = 0.3 }) {
    if (!apiKey) throw new Error('LLM not configured');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, max_tokens: maxTokens, temperature, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
      signal: AbortSignal.timeout(8000), // a slow AI must never hang the app
    });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
    const data = await res.json();
    return (data.choices?.[0]?.message?.content || '').trim();
  }
  return { enabled: Boolean(apiKey), complete };
}
module.exports = { createLlm };
