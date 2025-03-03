import { NextResponse } from 'next/server';
import { AnalysisParams, AnalysisResponse } from '@/app/components/tetrad/types/types';
import OpenAI from 'openai';

function cleanJsonResponse(content: string): string {
  // Remove markdown code blocks if present
  let cleaned = content.replace(/^```json\n?/, '').replace(/^```\n?/, '').replace(/\n?```$/, '');
  
  // Remove any leading/trailing whitespace
  cleaned = cleaned.trim();
  
  // Log the cleaned content for debugging
  console.log('Cleaned content:', cleaned);
  
  return cleaned;
}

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

// Helper function to set timeout for promises
const timeoutPromise = (promise, timeoutMs) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
};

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
  try {
    const { technology, tetradResults, model } = await request.json();
    console.log('Received exploration request:', { technology, model });

    const prompt = generateExplorationPrompt(technology, tetradResults);
    console.log('Generated exploration prompt:', prompt);

    // Get FLAI API key regardless of model path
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

    // Set up different models based on the path
    if (model === 'claude') {
      // This is now also using FLAI but with a different model
      console.log('Using FLAI API with meta-llama/Meta-Llama-3.1-70B-Instruct model...');
      
      try {
        const response = await timeoutPromise(
          openai.chat.completions.create({
            model: "meta-llama/Meta-Llama-3.1-70B-Instruct:latest", // First model for testing
            messages: [
              {
                role: "system",
                content: "You are an expert in media theory and McLuhan's tetrad analysis. Always return ONLY pure JSON without any markdown formatting or code blocks."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 2000
          }),
          60000 // 60 second timeout
        );

        if (!response.choices[0].message.content) {
          throw new Error('No content in model response');
        }

        // Log the raw response for debugging
        console.log('Raw FLAI (Model 1) response:', response.choices[0].message.content);

        // Clean and parse the response
        const cleanedContent = cleanJsonResponse(response.choices[0].message.content);
        
        try {
          const parsedContent = JSON.parse(cleanedContent);
          console.log('Parsed Model 1 content:', parsedContent);
          return NextResponse.json({ content: parsedContent });
        } catch (parseError) {
          console.error('JSON Parse Error. Content was:', cleanedContent);
          console.error('Parse error details:', parseError);
          
          // Return fallback if parsing fails
          return NextResponse.json({ 
            content: createFallbackExploration(technology),
            warning: 'Used fallback content due to Model 1 parsing error'
          });
        }
      } catch (timeoutError) {
        console.error('Model 1 API request timed out:', timeoutError);
        
        // Return fallback content if request times out
        return NextResponse.json({ 
          content: createFallbackExploration(technology),
          warning: 'Used fallback content due to Model 1 API timeout'
        });
      }
    } else {
      // Second model path (formerly "ollama")
      console.log('Using FLAI API with second model...');
      
      try {
        const response = await timeoutPromise(
          openai.chat.completions.create({
            model: "meta-llama/Llama-3.3-70B-Instruct:latest", // Second model for testing
            messages: [
              {
                role: "system",
                content: "You are an expert in media theory and McLuhan's tetrad analysis. Always return ONLY pure JSON without any markdown formatting or code blocks."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 2000
          }),
          60000 // 60 second timeout
        );

        if (!response.choices[0].message.content) {
          throw new Error('No content in model response');
        }

        // Log the raw response for debugging
        console.log('Raw FLAI (Model 2) response:', response.choices[0].message.content);

        // Clean and parse the response
        const cleanedContent = cleanJsonResponse(response.choices[0].message.content);
        
        try {
          const parsedContent = JSON.parse(cleanedContent);
          console.log('Parsed Model 2 content:', parsedContent);
          return NextResponse.json({ content: parsedContent });
        } catch (parseError) {
          console.error('JSON Parse Error. Content was:', cleanedContent);
          console.error('Parse error details:', parseError);
          
          // Return fallback if parsing fails
          return NextResponse.json({ 
            content: createFallbackExploration(technology),
            warning: 'Used fallback content due to Model 2 parsing error'
          });
        }
      } catch (timeoutError) {
        console.error('Model 2 API request timed out:', timeoutError);
        
        // Return fallback content if request times out
        return NextResponse.json({ 
          content: createFallbackExploration(technology),
          warning: 'Used fallback content due to Model 2 API timeout'
        });
      }
    }
  } catch (error) {
    console.error('API route error:', error);
    
    // Try to extract technology from the request for fallback
    let tech = 'this technology';
    try {
      const body = await request.json();
      tech = body.technology || tech;
    } catch (e) {
      // Ignore parsing error
    }
    
    return NextResponse.json({
      content: createFallbackExploration(tech),
      error: error instanceof Error ? error.message : 'Failed to process exploration request',
      warning: 'Used fallback content due to error'
    }, { status: 200 }); // Return 200 with fallback content
  }
}