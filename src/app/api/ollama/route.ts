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

function generatePrompt(params: AnalysisParams) {
  const { technology, parameters, temperature } = params;
  
  // Parameter guidance
  const temperatureGuidance = temperature < 0.33 
    ? '- Provide focused, conservative analysis with established impacts'
    : temperature < 0.66
    ? '- Balance established impacts with potential emerging effects'
    : '- Explore creative and speculative future implications';

  const timeScope = (parameters?.timeScope ?? 0) < 33 
    ? '- Focus on immediate and short-term effects'
    : (parameters?.timeScope ?? 0) < 66 
    ? '- Balance short and long-term implications'
    : '- Emphasize long-term and future implications';

  const scale = (parameters?.scale ?? 0) < 33
    ? '- Focus on individual impacts'
    : (parameters?.scale ?? 0) < 66
    ? '- Consider both individual and societal impacts'
    : '- Emphasize broader societal and cultural impacts';

  const depth = (parameters?.depth ?? 0) < 33
    ? '- Provide practical, concrete analysis'
    : (parameters?.depth ?? 0) < 66
    ? '- Balance practical and philosophical implications'
    : '- Delve into deeper philosophical implications';

  // Guides for content structure
  const effectsGuide = `Each effect should be:
- One to two sentences maximum
- Clear and direct
- Include a specific example
- Focus on concrete impact`;

  const considerationsGuide = `Write each consideration as natural prose that:
- Flows like an essay or article
- 2 to 3 sentences per consideration
- Uses no headings, bullet points, or structured sections
- Develops ideas through connected paragraphs
- Incorporates examples naturally within the text
- Provides analysis through flowing narrative`;

  return `Analyze ${technology} using McLuhan's tetrad of media effects. Return a pure JSON object with this structure:

{
  "enhancement": [
    "Concise statement of how ${technology} amplifies a specific capability, with one clear example.",
    "Direct description of an intensified pattern or behavior with concrete impact.",
    "Clear example of how ${technology} strengthens a particular aspect of society."
  ],
  "obsolescence": [
    "Specific statement of what ${technology} displaces, with a clear example.",
    "Direct observation of an element made obsolete, with concrete impact.",
    "Clear example of a transformed pattern or practice."
  ],
  "retrieval": [
    "Concise description of a past pattern revived by ${technology}, with modern example.",
    "Direct statement of a recovered historical element and its current relevance.",
    "Clear example of a revived practice and its contemporary impact."
  ],
  "reversal": [
    "Specific statement of how ${technology} transforms negatively when pushed to extremes.",
    "Direct description of a potential negative transformation with clear example.",
    "Concrete example of a systemic inversion with specific impact."
  ],
  "considerations": {
    "enhancement": "Write a flowing analysis of how ${technology} enhances our capabilities. Discuss real examples and implications naturally, as you would in an article or essay. Avoid any structured formats or sections. 2 to 3 sentences",
    
    "obsolescence": "Develop a narrative about what ${technology} is making obsolete. Weave examples and analysis together in natural prose, as in a thoughtful article. Include no headers or sections. 2 to 3 sentences",
    
    "retrieval": "Create a flowing discussion about how ${technology} brings back older practices in new forms. Write in natural prose that develops ideas through connected paragraphs. Avoid any structured format. 2 to 3 sentences",
    
    "reversal": "Present an essay-style analysis of ${technology}'s negative transformations. Incorporate examples and implications naturally in the text, without any sections or bullet points. 2 to 3 sentences"
  },
  "analysis": "A concise synthesis of key insights specific to ${technology}, supported by current examples and trends.",
  "confidence": 0.##
}

Analysis Parameters:
${temperatureGuidance}
${timeScope}
${scale}
${depth}
- Consider advancements for year ${parameters?.timeline || 2024}

For Effects:
${effectsGuide}

For Considerations:
${considerationsGuide}

IMPORTANT:
1. Effects should be concise one to two sentence statements
2. Write considerations as natural, flowing prose
3. DO NOT use any headings, sections, or bullet points in considerations
4. Write considerations like articles or essays with connected paragraphs
5. Return only valid JSON without markdown`;
}

function generateCounterpartPrompt(mainContent: any, technology: string) {
  return `Based on this McLuhan tetrad analysis of ${technology}, create counterpart perspectives that offer contrasting or alternative viewpoints:

ORIGINAL ENHANCEMENT POINTS:
${mainContent.enhancement.join('\n')}

ORIGINAL OBSOLESCENCE POINTS:
${mainContent.obsolescence.join('\n')}

ORIGINAL RETRIEVAL POINTS:
${mainContent.retrieval.join('\n')}

ORIGINAL REVERSAL POINTS:
${mainContent.reversal.join('\n')}

ORIGINAL CONSIDERATIONS:
Enhancement: ${mainContent.considerations.enhancement}
Obsolescence: ${mainContent.considerations.obsolescence}
Retrieval: ${mainContent.considerations.retrieval}
Reversal: ${mainContent.considerations.reversal}

Return counterpart content that presents alternative perspectives, potential limitations, and balancing considerations for each aspect of the tetrad. Follow these guidelines:
1. For each set of effects, provide 3 counterpoints that qualify or challenge the original perspectives
2. For each consideration, provide an alternative perspective that balances the original analysis
3. Focus on limitations, potential drawbacks, and important nuances
4. Maintain similar structure and length to the original content
5. Write in a thoughtful, balanced tone

Return ONLY a valid JSON object with this structure:
{
  "enhancement": {
    "points": [
      "First counterpoint about enhancement limitations",
      "Second counterpoint about enhancement risks",
      "Third counterpoint about enhancement challenges"
    ],
    "consideration": "Alternative perspective on enhancement considerations. 2 to 3 sentences"
  },
  "obsolescence": {
    "points": [
      "First counterpoint about obsolescence limitations",
      "Second counterpoint about obsolescence risks",
      "Third counterpoint about obsolescence challenges"
    ],
    "consideration": "Alternative perspective on obsolescence considerations. 2 to 3 sentences"
  },
  "retrieval": {
    "points": [
      "First counterpoint about retrieval limitations",
      "Second counterpoint about retrieval risks",
      "Third counterpoint about retrieval challenges"
    ],
    "consideration": "Alternative perspective on retrieval considerations. 2 to 3 sentences"
  },
  "reversal": {
    "points": [
      "First counterpoint about reversal limitations",
      "Second counterpoint about reversal risks",
      "Third counterpoint about reversal challenges"
    ],
    "consideration": "Alternative perspective on reversal considerations. 2 to 3 sentences"
  }
}`;
}

export async function POST(request: Request) {
  try {
    const params: AnalysisParams = await request.json();
    console.log('Received parameters:', params);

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
      // Step 1: Generate the main tetrad analysis
      console.log('Generating main analysis...');
      const mainResponse = await openai.chat.completions.create({
        model: "meta-llama/Llama-3.3-70B-Instruct:latest",
        messages: [
          {
            role: "system",
            content: "You are an expert in media theory and McLuhan's tetrad analysis. Always return ONLY pure JSON without any markdown formatting or code blocks."
          },
          {
            role: "user",
            content: generatePrompt(params)
          }
        ],
        temperature: params.temperature || 0.7,
      });

      if (!mainResponse.choices[0].message.content) {
        throw new Error('No content in main model response');
      }

      // Clean and parse the main response
      console.log('Raw main response content:', mainResponse.choices[0].message.content);
      const cleanedMainContent = cleanJsonResponse(mainResponse.choices[0].message.content);
      
      let parsedMainContent;
      try {
        parsedMainContent = JSON.parse(cleanedMainContent);
      } catch (parseError) {
        console.error('JSON Parse Error for main content:', cleanedMainContent);
        console.error('Parse error details:', parseError);
        throw new Error(`Failed to parse main model response: ${parseError.message}`);
      }

      // Step 2: Generate the counterpart analysis
      console.log('Generating counterpart analysis...');
      const counterpartResponse = await openai.chat.completions.create({
        model: "meta-llama/Llama-3.3-70B-Instruct:latest",
        messages: [
          {
            role: "system",
            content: "Generate counterpart perspectives and balancing considerations that offer alternative viewpoints to the main McLuhan tetrad analysis."
          },
          {
            role: "user",
            content: generateCounterpartPrompt(parsedMainContent, params.technology)
          }
        ],
        temperature: Math.min((params.temperature || 0.7) + 0.1, 0.9), // Slightly higher temperature for more creative alternatives
      });

      if (!counterpartResponse.choices[0].message.content) {
        throw new Error('No content in counterpart model response');
      }

      // Clean and parse the counterpart response
      console.log('Raw counterpart response content:', counterpartResponse.choices[0].message.content);
      const cleanedCounterpartContent = cleanJsonResponse(counterpartResponse.choices[0].message.content);
      
      let parsedCounterpartContent;
      try {
        parsedCounterpartContent = JSON.parse(cleanedCounterpartContent);
      } catch (parseError) {
        console.error('JSON Parse Error for counterpart content:', cleanedCounterpartContent);
        console.error('Parse error details:', parseError);
        
        // If counterpart parsing fails, continue with just the main content
        console.warn('Continuing with only main content due to counterpart parsing failure');
        return NextResponse.json({ 
          content: parsedMainContent,
          warning: 'Counterpart content generation failed'
        });
      }

      // Step 3: Combine both analyses and return
      const combinedContent = {
        ...parsedMainContent,
        counterpart: parsedCounterpartContent
      };

      return NextResponse.json({ content: combinedContent });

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
    console.error('Route handler error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}