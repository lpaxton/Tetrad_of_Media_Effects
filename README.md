# Tetrad of Media Effects

Analyze any technology or medium using Marshall McLuhan's four laws of media — **enhancement, obsolescence, retrieval, and reversal**. The app generates a tetrad analysis, contrasting "counterpart" perspectives, deeper exploration prompts, product ideas, and a McLuhan-persona chatbot, all powered by the Anthropic Claude API.

Built with Next.js 15 (App Router), React 19, Tailwind CSS, and the Anthropic TypeScript SDK.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set your Anthropic API key (the SDK reads `ANTHROPIC_API_KEY` automatically). Create a `.env.local` file:

   ```bash
   ANTHROPIC_API_KEY=sk-ant-...

   # Optional — local Ollama backup (defaults shown)
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.1

   # Optional — skip the live "disruptive companies" lookup, use sample data
   USE_MOCK_DATA=true
   ```

### Providers: Claude primary, Ollama backup

Claude (`claude-opus-4-8`) is the primary provider. A locally-running [Ollama](https://ollama.com) instance is the backup:

- Most routes call Claude and **automatically fall back to local Ollama** if the Claude call fails (e.g. no key, network down, rate limited).
- The UI's model toggle can also target Ollama **explicitly** — that path goes straight to your local model.

To enable the backup, run Ollama on the same machine:

```bash
ollama serve          # start the local server
ollama pull llama3.1  # pull the model named by OLLAMA_MODEL
```

If Ollama isn't running, the explicit-Ollama path returns a clear "could not reach local Ollama" error; the Claude-primary paths are unaffected.

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## How it works

The UI ([src/app/components/tetrad/mcluhan-analyzer.tsx](src/app/components/tetrad/mcluhan-analyzer.tsx)) calls a set of API routes under [src/app/api](src/app/api):

| Route | Purpose |
| --- | --- |
| `/api/claude` | Main tetrad analysis + counterpart perspectives + disruptive-companies (Claude, Ollama fallback) |
| `/api/ollama` | Same analysis, served by the local Ollama model |
| `/api/exploration` | Examples + thought-provoking questions per tetrad quadrant |
| `/api/mcluhan-chatbot` | McLuhan-persona debate chatbot |
| `/api/product-ideas` | Product concepts derived from the analysis |
| `/api/question-deep-dive` | Long-form answer to a single exploration question |

Provider selection is centralized in [src/app/lib/llm.ts](src/app/lib/llm.ts) (Claude primary via [src/app/lib/anthropic.ts](src/app/lib/anthropic.ts), with fallback to local Ollama via [src/app/lib/ollama.ts](src/app/lib/ollama.ts)). JSON-shaped responses use schema-constrained structured outputs on both providers — Claude's Messages API `output_config.format` and Ollama's `format` parameter — so no response-cleaning hacks are needed.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Anthropic API Documentation](https://platform.claude.com/docs)
