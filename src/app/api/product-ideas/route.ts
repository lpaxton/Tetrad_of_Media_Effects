// src/app/api/product-ideas/route.ts
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function generateProductIdeasPrompt(technology: string, tetradResults: any, timeline: number) {
  return `As an innovation consultant with expertise in Marshall McLuhan's media theory, generate 3 innovative product ideas based on this McLuhan tetrad analysis of ${technology}.

TETRAD ANALYSIS:
Enhancement: ${JSON.stringify(tetradResults?.enhancement || [], null, 2)}
Obsolescence: ${JSON.stringify(tetradResults?.obsolescence || [], null, 2)}
Retrieval: ${JSON.stringify(tetradResults?.retrieval || [], null, 2)}
Reversal: ${JSON.stringify(tetradResults?.reversal || [], null, 2)}

Critical Considerations:
Enhancement: ${tetradResults?.considerations?.enhancement || ""}
Obsolescence: ${tetradResults?.considerations?.obsolescence || ""}
Retrieval: ${tetradResults?.considerations?.retrieval || ""}
Reversal: ${tetradResults?.considerations?.reversal || ""}

Analysis Summary: ${tetradResults?.analysis || ""}

Timeline year for products: ${timeline}

Create 3 engaging product ideas that leverage McLuhan's insights. Format each product idea exactly like this example:

1. **EduLens**: An AR-powered education platform that utilizes Smart Glasses to create interactive 3D models for students. This platform would enable teachers to create customized lesson plans, and students could use the EduLens app to visualize complex concepts in an immersive and engaging way. The app could also include features such as virtual labs, interactive quizzes, and collaborative workspaces to enhance the learning experience.
Example: A biology teacher uses EduLens to create a 3D model of the human brain, allowing students to explore and interact with different parts of the brain in a virtual environment. The teacher can then use the app to assess student understanding and provide real-time feedback.

Each product must:
- Address a clear need or opportunity identified in the tetrad analysis
- Balance technological innovation with human-centered design
- Have realistic market potential within the specified timeline
- Incorporate McLuhan's media theory concepts in a meaningful way
- Follow EXACTLY the format shown in the example above

Output ONLY these 3 product ideas, without any introduction or conclusion. Format them as shown in the example above, with numbering, bolded product name, detailed description, and an example scenario.`;
}

export async function POST(request: NextRequest) {
  try {
    const { technology, tetradResults, timeline } = await request.json();
    console.log('Received product ideas request:', { technology, timeline });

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

    try {
      // Generate product ideas
      console.log('Generating product ideas...');
      const ideasResponse = await openai.chat.completions.create({
        model: "meta-llama/Llama-3.3-70B-Instruct:latest",
        messages: [
          {
            role: "system",
            content: "You are an innovation consultant who specializes in applying Marshall McLuhan's media theory to create innovative product concepts."
          },
          {
            role: "user",
            content: generateProductIdeasPrompt(technology, tetradResults, timeline)
          }
        ],
        temperature: 0.8, // Higher temperature for more creative ideas
      });

      if (!ideasResponse.choices[0].message.content) {
        throw new Error('No content in model response');
      }

      const responseContent = ideasResponse.choices[0].message.content;
      console.log('Product ideas generated:', responseContent.substring(0, 100) + '...');
      
      return NextResponse.json({ content: responseContent });

    } catch (error: any) {
      console.error('API call error:', error);
      return NextResponse.json({
        error: 'API call failed',
        details: {
          message: error.message,
          status: error.status,
          code: error.code
        }
      }, { status: error.status || 500 });
    }
    
  } catch (error) {
    console.error('Product ideas error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}