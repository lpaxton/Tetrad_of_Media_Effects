import { NextResponse } from 'next/server';
import OpenAI from 'openai';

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

// Helper function to set timeout for promises
const timeoutPromise = (promise, timeoutMs) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
};

// Get response from first model (formerly Claude)
async function getFirstModelResponse(prompt: string) {
  const apiKey = process.env.FLAI_API_KEY;
  if (!apiKey) {
    throw new Error('FLAI API key not found in environment variables');
  }

  const openai = new OpenAI({
    baseURL: process.env.FLAI_API_BASE_URL || 'https://flai-dev.fmr.com/api/',
    apiKey: apiKey,
    defaultHeaders: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  console.log('Sending question to first model (Meta-Llama-3.1-70B-Instruct)...');
  const response = await timeoutPromise(
    openai.chat.completions.create({
      model: "meta-llama/Meta-Llama-3.1-70B-Instruct:latest",
      messages: [
        {
          role: "system",
          content: "You are an expert in media theory and McLuhan's tetrad analysis. Provide thoughtful, detailed responses that are focused on the specific question being asked."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1000
    }),
    60000 // 60 second timeout
  );

  if (!response.choices[0].message.content) {
    throw new Error('No content in first model response');
  }

  // Clean up any markdown formatting if needed
  let content = response.choices[0].message.content.trim();
  
  // Remove any thinking/planning content before the actual response
  content = content
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return content;
}

// Get response from second model (formerly Ollama)
async function getSecondModelResponse(prompt: string) {
  const apiKey = process.env.FLAI_API_KEY;
  if (!apiKey) {
    throw new Error('FLAI API key not found in environment variables');
  }

  const openai = new OpenAI({
    baseURL: process.env.FLAI_API_BASE_URL || 'https://flai-dev.fmr.com/api/',
    apiKey: apiKey,
    defaultHeaders: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  console.log('Sending question to second model (Llama-3.3-70B-Instruct)...');
  const response = await timeoutPromise(
    openai.chat.completions.create({
      model: "meta-llama/Llama-3.3-70B-Instruct:latest",
      messages: [
        {
          role: "system",
          content: "You are an expert in media theory and McLuhan's tetrad analysis. Provide thoughtful, detailed responses that are focused on the specific question being asked."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1000
    }),
    60000 // 60 second timeout
  );

  if (!response.choices[0].message.content) {
    throw new Error('No content in second model response');
  }

  // Clean up any markdown formatting if needed
  let content = response.choices[0].message.content.trim();
  
  // Remove any thinking/planning content before the actual response
  content = content
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return content;
}

// Create fallback response
function createFallbackResponse(technology: string, question: string, category: string) {
  return `The ${category} aspect of ${technology} presents an interesting dimension to consider in McLuhan's tetrad framework. 

When examining the question "${question}", we should consider how ${technology} both shapes and is shaped by our social and cultural contexts. McLuhan would encourage us to look beyond the obvious features and examine the deeper patterns of change that emerge from this technology's implementation and adoption.

From a balanced perspective, we can appreciate the specific benefits this brings while remaining mindful of potential challenges. The key is maintaining a critical awareness of both immediate effects and longer-term transformations that may not be immediately apparent.`;
}

export async function POST(request: Request) {
  try {
    const { question, category, technology, model = 'claude' } = await request.json();
    console.log('Received question deep dive request:', { question, category, technology, model });

    if (!question || !category || !technology) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const prompt = generatePrompt(technology, question, category);
    let content: string;

    try {
      if (model === 'ollama') {
        // Second model path (formerly Ollama)
        content = await getSecondModelResponse(prompt);
      } else {
        // First model path (formerly Claude)
        content = await getFirstModelResponse(prompt);
      }

      return NextResponse.json({
        content,
        service: model
      });
    } catch (error) {
      console.error('Model response error:', error);
      
      // Return fallback content if model fails
      const fallbackContent = createFallbackResponse(technology, question, category);
      
      return NextResponse.json({
        content: fallbackContent,
        service: model,
        warning: 'Using fallback content due to model error'
      });
    }
  } catch (error) {
    console.error('Question deep dive error:', error);

    let errorMessage = 'Failed to process question deep dive request';
    let statusCode = 500;
    let tech = 'this technology';
    let cat = 'this aspect';
    let q = 'this question';

    // Try to extract request parameters for fallback
    try {
      const body = await request.json();
      tech = body.technology || tech;
      cat = body.category || cat;
      q = body.question || q;
    } catch (e) {
      // Ignore parsing error
    }

    // Create fallback content
    const fallbackContent = createFallbackResponse(tech, q, cat);

    // Return fallback with 200 status instead of error
    return NextResponse.json({
      content: fallbackContent,
      warning: error instanceof Error ? error.message : 'Unknown error',
      fallback: true
    }, { status: 200 });
  }
}