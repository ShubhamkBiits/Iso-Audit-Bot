export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaModelInfo {
  name: string;
  size?: number;
  modified_at?: string;
}

export const OLLAMA_BASE_URL =
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_OLLAMA_URL?.replace(
    /\/+$/,
    ''
  ) || 'http://10.10.0.86:11434';

export async function listOllamaModels(baseUrl = OLLAMA_BASE_URL): Promise<string[]> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}/api/tags`);
  if (!res.ok) {
    throw new Error(`Failed to load models from ${cleanBase}/api/tags (${res.status})`);
  }
  const data = (await res.json()) as { models?: OllamaModelInfo[] };
  return (data.models || []).map((m) => m.name).filter(Boolean);
}

export async function chatWithOllama(params: {
  model: string;
  messages: OllamaChatMessage[];
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<string> {
  const cleanBase = (params.baseUrl || OLLAMA_BASE_URL).replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      stream: false,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(body || `Ollama chat request failed (${res.status})`);
  }

  const data = (await res.json()) as { message?: { content?: string } };
  return (data.message?.content || '').trim();
}