/**
 * Local Ollama client — the offline/backup provider.
 *
 * Talks to an Ollama server running on the local machine via its native REST
 * API (no SDK needed). Start Ollama with `ollama serve` and pull a model, e.g.
 * `ollama pull llama3.1`. Configure with env vars:
 *   OLLAMA_BASE_URL  (default http://localhost:11434)
 *   OLLAMA_MODEL     (default llama3.1)
 */

const BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.1';

interface ChatResponse {
  message?: { content?: string };
  error?: string;
}

async function chat({
  system,
  prompt,
  maxTokens,
  format,
}: {
  system: string;
  prompt: string;
  maxTokens: number;
  format?: Record<string, unknown>;
}): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        // When a JSON schema is supplied Ollama constrains the output to it.
        ...(format ? { format } : {}),
        options: { num_predict: maxTokens },
      }),
    });
  } catch (err) {
    // Connection refused etc. — Ollama isn't running locally.
    throw new Error(
      `Could not reach local Ollama at ${BASE_URL}. Is it running? (${
        err instanceof Error ? err.message : String(err)
      })`
    );
  }

  if (!response.ok) {
    throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as ChatResponse;
  if (data.error) {
    throw new Error(`Ollama error: ${data.error}`);
  }

  return (data.message?.content ?? '').trim();
}

/** Plain text completion from the local model. */
export async function generateText({
  system,
  prompt,
  maxTokens = 2000,
}: {
  system: string;
  prompt: string;
  maxTokens?: number;
}): Promise<string> {
  return chat({ system, prompt, maxTokens });
}

/** JSON-schema-constrained completion from the local model. */
export async function generateJSON<T = unknown>({
  system,
  prompt,
  schema,
  maxTokens = 4096,
}: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<T> {
  const text = await chat({ system, prompt, maxTokens, format: schema });
  return JSON.parse(text) as T;
}
