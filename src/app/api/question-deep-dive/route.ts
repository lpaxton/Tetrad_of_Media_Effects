import { NextResponse } from 'next/server';
import { generateText, type Provider } from '@/app/lib/llm';

function generatePrompt(technology: string, question: string, category: string) {
  return `Analyze the following question about ${technology} in the context of McLuhan's tetrad of media effects, specifically focusing on the ${category} aspect:

Question: "${question}"

Provide a thoughtful, detailed response that:
1. Addresses the question directly
2. Draws on specific examples and real-world implications
3. Considers both immediate and long-term effects
4. References McLuhan's media theory where relevant
5. Offers balanced perspectives on potential benefits and challenges

Keep the response focused, insightful, and approximately 2-3 paragraphs long.`;
}

// Get a deep-dive response (Claude primary, local Ollama fallback)
async function getResponse(prompt: string, prefer?: Provider) {
  const content = await generateText({
    system:
      "You are an expert in media theory and McLuhan's tetrad analysis. Provide thoughtful, detailed responses that are focused on the specific question being asked.",
    prompt,
    maxTokens: 1000,
    prefer,
  });

  // Strip any stray formatting
  return content
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Create fallback response
function createFallbackResponse(technology: string, question: string, category: string) {
  return `The ${category} aspect of ${technology} presents an interesting dimension to consider in McLuhan's tetrad framework. 

When examining the question "${question}", we should consider how ${technology} both shapes and is shaped by our social and cultural contexts. McLuhan would encourage us to look beyond the obvious features and examine the deeper patterns of change that emerge from this technology's implementation and adoption.

From a balanced perspective, we can appreciate the specific benefits this brings while remaining mindful of potential challenges. The key is maintaining a critical awareness of both immediate effects and longer-term transformations that may not be immediately apparent.`;
}

export async function POST(request: Request) {
  const { question, category, technology, model = 'claude' } = await request.json();
  console.log('Received question deep dive request:', { question, category, technology, model });

  if (!question || !category || !technology) {
    return NextResponse.json(
      { error: 'Missing required parameters' },
      { status: 400 }
    );
  }

  try {
    const content = await getResponse(
      generatePrompt(technology, question, category),
      model as Provider | undefined
    );
    return NextResponse.json({ content, service: model });
  } catch (error) {
    console.error('Question deep dive error, returning fallback content:', error);
    return NextResponse.json({
      content: createFallbackResponse(technology, question, category),
      service: model,
      warning: error instanceof Error ? error.message : 'Using fallback content due to model error',
      fallback: true,
    });
  }
}