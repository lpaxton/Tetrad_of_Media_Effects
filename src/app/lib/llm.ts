/**
 * Provider orchestration.
 *
 * Claude (Anthropic) is the primary provider; a locally-running Ollama instance
 * is the backup. Callers express a preference:
 *   - prefer 'claude' (or omitted): call Claude, and if it fails fall back to
 *     local Ollama.
 *   - prefer 'ollama': call local Ollama directly (the explicit "use the local
 *     model" path that the UI's model toggle targets).
 */
import * as claude from './anthropic';
import * as ollama from './ollama';

export type Provider = 'claude' | 'ollama';

interface TextOpts {
  system: string;
  prompt: string;
  maxTokens?: number;
  prefer?: Provider;
}

interface JSONOpts {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
  prefer?: Provider;
}

export async function generateText({ prefer, ...opts }: TextOpts): Promise<string> {
  if (prefer === 'ollama') {
    return ollama.generateText(opts);
  }
  try {
    return await claude.generateText(opts);
  } catch (err) {
    console.warn('Claude unavailable, falling back to local Ollama:', err);
    return ollama.generateText(opts);
  }
}

export async function generateJSON<T = unknown>({ prefer, ...opts }: JSONOpts): Promise<T> {
  if (prefer === 'ollama') {
    return ollama.generateJSON<T>(opts);
  }
  try {
    return await claude.generateJSON<T>(opts);
  } catch (err) {
    console.warn('Claude unavailable, falling back to local Ollama:', err);
    return ollama.generateJSON<T>(opts);
  }
}
