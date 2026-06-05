import Anthropic from '@anthropic-ai/sdk';

/** Default model for all analysis. */
export const MODEL = 'claude-opus-4-8';

/**
 * Lazily-constructed, memoized Anthropic client.
 *
 * The SDK reads the API key from the ANTHROPIC_API_KEY environment variable and
 * throws at construction if it is missing. Constructing on first use (rather than
 * at module load) keeps `next build` from failing when the key isn't present in
 * the build environment — the client is only created when a route is actually hit.
 */
let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic();
  }
  return client;
}

/**
 * Pull the concatenated text out of a Messages API response, ignoring any
 * non-text blocks (thinking, tool use, etc.).
 */
export function getText(message: Anthropic.Message): string {
  return message.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
}

/**
 * Run a plain text completion.
 *
 * Note: Opus 4.x does not accept `temperature`/`top_p`/`top_k` — steer tone
 * and creativity through the prompt instead.
 */
export async function generateText({
  system,
  prompt,
  maxTokens = 2000,
}: {
  system: string;
  prompt: string;
  maxTokens?: number;
}): Promise<string> {
  const message = await getClient().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: prompt }],
  });
  return getText(message);
}

/**
 * Run a completion constrained to a JSON Schema using the Messages API
 * structured-output format. The returned text is guaranteed to be valid JSON
 * matching `schema`, so callers can `JSON.parse` it directly — no markdown
 * stripping required.
 */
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
  const message = await getClient().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    output_config: { format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: prompt }],
  });
  return JSON.parse(getText(message)) as T;
}
