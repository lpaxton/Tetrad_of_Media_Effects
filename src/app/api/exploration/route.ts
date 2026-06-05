import { NextResponse } from 'next/server';
import { generateJSON, type Provider } from '@/app/lib/llm';
import { EXPLORATION_SCHEMA } from '@/app/lib/schemas';

function generateExplorationPrompt(technology: string, tetradResults: any) {
  return `You are tasked with providing deeper insights into the McLuhan tetrad analysis of ${technology}. Provide your response in a strict JSON format matching this exact structure:

{
  "enhancement": {
    "example": "A clear, specific real-world example demonstrating enhancement",
    "questions": [
      "First thought-provoking question about enhancement?",
      "Second thought-provoking question about enhancement?"
    ]
  },
  "obsolescence": {
    "example": "A clear, specific real-world example demonstrating obsolescence",
    "questions": [
      "First thought-provoking question about obsolescence?",
      "Second thought-provoking question about obsolescence?"
    ]
  },
  "retrieval": {
    "example": "A clear, specific real-world example demonstrating retrieval",
    "questions": [
      "First thought-provoking question about retrieval?",
      "Second thought-provoking question about retrieval?"
    ]
  },
  "reversal": {
    "example": "A clear, specific real-world example demonstrating reversal",
    "questions": [
      "First thought-provoking question about reversal?",
      "Second thought-provoking question about reversal?"
    ]
  }
}

Base your exploration on these initial analysis insights:
Enhancement: ${tetradResults.enhancement.join('; ')}
Obsolescence: ${tetradResults.obsolescence.join('; ')}
Retrieval: ${tetradResults.retrieval.join('; ')}
Reversal: ${tetradResults.reversal.join('; ')}

Important: Your response must be valid JSON that exactly matches the structure shown above. Make sure examples are concrete and specific, and questions are thought-provoking and open-ended.`;
}

// Create fallback exploration content
function createFallbackExploration(technology: string) {
  return {
    "enhancement": {
      "example": `The rise of ${technology} enables seamless communication across global distances, as demonstrated by remote work teams collaborating in real-time despite being in different time zones.`,
      "questions": [
        `How might ${technology} transform our understanding of human connection and community in the next decade?`,
        `What new capabilities might emerge when ${technology} is integrated with emerging AI systems?`
      ]
    },
    "obsolescence": {
      "example": `Traditional in-person meetings are becoming less necessary as ${technology} provides alternative means of collaboration, as seen in the rise of digital-first companies that operate without physical offices.`,
      "questions": [
        `What valuable aspects of face-to-face interaction might be lost as ${technology} becomes more prevalent?`,
        `How might traditional institutions adapt to remain relevant in a world transformed by ${technology}?`
      ]
    },
    "retrieval": {
      "example": `${technology} revives community-based information sharing similar to pre-industrial village life, now seen in digital communities where knowledge and resources are collectively maintained.`,
      "questions": [
        `In what ways does ${technology} recreate ancient social patterns in modern contexts?`,
        `How might we better recognize and leverage the historical patterns being retrieved by ${technology}?`
      ]
    },
    "reversal": {
      "example": `While designed to increase connection, ${technology} can lead to isolation when used excessively, as evidenced by studies showing correlations between heavy usage and reported feelings of loneliness.`,
      "questions": [
        `At what point might the benefits of ${technology} begin to reverse into their opposite effects?`,
        `What safeguards could be developed to prevent the negative transformations of ${technology}?`
      ]
    }
  };
}

export async function POST(request: Request) {
  let technology = 'this technology';
  try {
    const body = await request.json();
    technology = body.technology || technology;
    const { tetradResults, model } = body;
    console.log('Received exploration request:', { technology, model });

    const prompt = generateExplorationPrompt(technology, tetradResults);

    const parsedContent = await generateJSON({
      system:
        "You are an expert in media theory and McLuhan's tetrad analysis.",
      prompt,
      schema: EXPLORATION_SCHEMA,
      maxTokens: 2000,
      prefer: model as Provider | undefined,
    });

    return NextResponse.json({ content: parsedContent });
  } catch (error) {
    console.error('Exploration route error, returning fallback content:', error);

    // Return 200 with fallback content so the UI degrades gracefully
    return NextResponse.json({
      content: createFallbackExploration(technology),
      error: error instanceof Error ? error.message : 'Failed to process exploration request',
      warning: 'Used fallback content due to error',
    });
  }
}