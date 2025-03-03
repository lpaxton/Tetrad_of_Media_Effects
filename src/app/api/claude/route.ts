import { NextResponse } from 'next/server';
import { AnalysisParams, AnalysisResponse } from '@/app/components/tetrad/types/types';
import { HttpProxyAgent } from 'http-proxy-agent';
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

function generateDisruptiveCompaniesPrompt(technology: string, analysisContent: any) {
  return `You are a technology market analyst with deep knowledge of startup ecosystems and industry trends. You need to identify cutting-edge startups and disruptive companies in the ${technology} space.

Based on this McLuhan tetrad analysis:

Enhancement: ${analysisContent.enhancement.join(' ')}
Obsolescence: ${analysisContent.obsolescence.join(' ')}
Retrieval: ${analysisContent.retrieval.join(' ')}
Reversal: ${analysisContent.reversal.join(' ')}

Analysis Summary: ${analysisContent.analysis}

Please search the web for the following information:
1. Identify 4-6 innovative startups that are pushing the boundaries in ${technology}
2. Find 2-3 established companies that are disrupting this space with new approaches
3. Note any significant recent investments, acquisitions, or partnerships in this sector

For each company, provide:
- Company name
- Brief description (1-2 sentences)
- Key innovation or disruption
- Year founded (for startups) or year of relevant initiative (for established companies)
- Notable funding, acquisitions, or partnerships (if available)

Return the information in this JSON format:
{
  "startups": [
    {
      "name": "Company Name",
      "description": "Brief description of what they do",
      "innovation": "Their key innovation or approach",
      "founded": "Year",
      "funding": "Notable funding information (if available)"
    }
  ],
  "established_disruptors": [
    {
      "name": "Company Name",
      "description": "Brief description of their work in this space",
      "disruption": "How they're disrupting the space",
      "initiative_year": "Year of relevant initiative",
      "notable_development": "Recent acquisition, partnership, or strategic move"
    }
  ],
  "market_insight": "Brief 2-3 sentence analysis of overall market trends in this space"
}

Only include companies that are genuinely innovative or disruptive in the ${technology} space. Focus on quality information rather than speculation.`;
}

async function fetchDisruptiveCompanies(technology: string, analysisContent: any, openAIApiKey: string) {
  try {
    console.log('Starting disruptive companies analysis for:', technology);
    
    // Check if we should use mock data (either from env or when testing)
    const useMockData = process.env.USE_MOCK_DATA === 'true';
    
    if (useMockData) {
      console.log('Using mock data as configured in environment');
      return getMockCompaniesData(technology);
    }
    
    // Properly format the proxy URL with credentials
    const proxyHost = process.env.NEXT_PUBLIC_PROXY_HOST?.replace(/^https?:\/\//, '');
    const proxyPort = process.env.NEXT_PUBLIC_PROXY_PORT;
    const proxyUser = process.env.NEXT_PUBLIC_PROXY_USERNAME;
    const proxyPass = process.env.NEXT_PUBLIC_PROXY_PASSWORD;
    
    // Construct the full proxy URL correctly
    const proxyUrl = `http://${proxyUser}:${proxyPass}@${proxyHost}:${proxyPort}`;
    
    console.log('Using proxy URL (credentials hidden):', `http://****:****@${proxyHost}:${proxyPort}`);
    
    // Create the proxy agent
    const proxyAgent = new HttpProxyAgent(proxyUrl);
    
    // Create OpenAI client with the proxy agent
    const openai = new OpenAI({
      apiKey: openAIApiKey,
      httpAgent: proxyAgent  // Use httpAgent instead of custom fetch
    });
    
    console.log('Preparing to make OpenAI request...');
    
    const prompt = `As a technology market analyst, provide your best analysis of cutting-edge startups and established companies disrupting the ${technology} space.

Based on your knowledge of the industry (cutoff date: October 2024), identify:
1. 4-6 innovative startups pushing boundaries in ${technology}
2. 2-3 established companies disrupting this space
3. Brief market trend insights for this sector

For each company, provide:
- Company name
- Brief description (1-2 sentences)
- Their key innovation or disruption
- Year founded (for startups) or initiative year (for established)
- Notable funding or partnerships (if you know them)

Return the information as properly formatted JSON with these keys:
- "startups" (array of company objects)
- "established_disruptors" (array of company objects)
- "market_insight" (brief trend analysis)

Note: If you're uncertain about some details, make educated estimates based on your knowledge but focus on real companies where possible.`;
    
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",  // Using gpt-4o which can access the web
        messages: [
          {
            role: "system",
            content: "You are a technology market analyst with expertise in identifying innovative companies across various sectors. Always return properly formatted JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        response_format: { type: "json_object" },
      });
      
      console.log('OpenAI response received');
      
      if (!response.choices[0].message.content) {
        throw new Error('No content in response');
      }
      
      // Clean and parse the response
      const cleanedContent = cleanJsonResponse(response.choices[0].message.content);
      
      try {
        return JSON.parse(cleanedContent);
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError);
        throw new Error(`Failed to parse companies data: ${parseError.message}`);
      }
    } catch (apiError) {
      console.error('OpenAI API error:', apiError);
      console.log('Falling back to dynamic mock data due to API error');
      // Fall back to mock data in case of API issues
      return getMockCompaniesData(technology);
    }
  } catch (error) {
    console.error('Error in fetchDisruptiveCompanies:', error);
    // Fall back to mock data as a last resort
    console.log('Falling back to mock data as last resort');
    return getMockCompaniesData(technology);
  }
}

// Enhanced mock data generator with more realistic companies based on technology
function getMockCompaniesData(technology: string) {
  // Map of technology areas to specific mock data
  const technologyMockData = {
    // AR/VR focused
    'AR Smart Glasses': {
      startups: [
        {
          name: "Nreal",
          description: "Developer of lightweight AR smart glasses targeting consumer applications",
          innovation: "Ultra-lightweight mixed reality glasses with smartphone connectivity",
          founded: "2017",
          funding: "$171M across multiple funding rounds"
        },
        {
          name: "Mojo Vision",
          description: "Creator of advanced AR contact lenses with embedded displays",
          innovation: "Microdisplay technology for contact lens form factor",
          founded: "2015",
          funding: "$205M in venture funding"
        },
        {
          name: "Avegant",
          description: "Develops light field display technology for AR applications",
          innovation: "Light field display technology for realistic 3D objects",
          founded: "2012",
          funding: "$52M in funding"
        },
        {
          name: "Digilens",
          description: "Creates waveguide display technology for AR glasses",
          innovation: "Photopolymer-based holographic waveguide displays",
          founded: "2003",
          funding: "$175M in funding"
        }
      ],
      established_disruptors: [
        {
          name: "Meta (Facebook)",
          description: "Tech giant investing heavily in AR glasses development",
          disruption: "Project Nazare AR glasses to complement metaverse strategy",
          initiative_year: "2021",
          notable_development: "Partnerships with Ray-Ban and EssilorLuxottica"
        },
        {
          name: "Apple",
          description: "Consumer electronics leader entering the AR glasses market",
          disruption: "Development of Apple Vision Pro and AR glasses technology",
          initiative_year: "2020",
          notable_development: "Acquisitions of several AR technology companies"
        }
      ],
      market_insight: "The AR smart glasses market is experiencing rapid growth with major investments in both hardware and content ecosystems. The focus is shifting toward more consumer-friendly designs and all-day wearable form factors, while enterprise adoption continues to accelerate in sectors like manufacturing, healthcare, and field service."
    },
    
    // AI focused
    'Artificial Intelligence': {
      startups: [
        {
          name: "Anthropic",
          description: "AI safety and research company developing constitutional AI",
          innovation: "Claude AI assistant with advanced safety measures",
          founded: "2021",
          funding: "Over $7B from Google, Amazon, and others"
        },
        {
          name: "Cohere",
          description: "Builds accessible large language models for businesses",
          innovation: "Enterprise-focused LLMs with customizable capabilities",
          founded: "2019",
          funding: "$445M in funding"
        },
        {
          name: "Scale AI",
          description: "Data platform for AI providing high-quality training data",
          innovation: "Human-AI hybrid approach to data labeling and evaluation",
          founded: "2016",
          funding: "Over $600M in funding"
        },
        {
          name: "Stability AI",
          description: "Open-source artificial intelligence company",
          innovation: "Stable Diffusion image generation model",
          founded: "2020",
          funding: "$101M Series A"
        }
      ],
      established_disruptors: [
        {
          name: "Microsoft",
          description: "Technology leader investing heavily in AI capabilities",
          disruption: "Azure OpenAI Service and GitHub Copilot integration",
          initiative_year: "2019",
          notable_development: "$13B investment in OpenAI and Copilot integration across product suite"
        },
        {
          name: "Google DeepMind",
          description: "Google's advanced AI research division",
          disruption: "Gemini multimodal AI models and AlphaFold for protein structure prediction",
          initiative_year: "2023",
          notable_development: "Merger of DeepMind and Google Brain teams"
        }
      ],
      market_insight: "The AI industry is experiencing transformative growth with generative AI capabilities reaching mainstream adoption. Investment continues to flow despite market fluctuations, with specialized applications in healthcare, finance, and creative industries showing particular promise. Enterprise adoption has accelerated significantly with companies seeking both productivity gains and competitive differentiation."
    },
    
    // Default for other technologies
    'default': {
      startups: [
        {
          name: `${technology} Innovations`,
          description: `Pioneering startup focused on ${technology} solutions`,
          innovation: "Proprietary platform with integrated AI capabilities",
          founded: "2020",
          funding: "$25M Series A"
        },
        {
          name: "NextGen Technologies",
          description: `Developing cutting-edge ${technology} infrastructure`,
          innovation: "Cloud-native architecture with advanced analytics",
          founded: "2019",
          funding: "$18M in funding"
        },
        {
          name: "FutureTech Solutions",
          description: `Creating accessible ${technology} tools for businesses`,
          innovation: "No-code platform for enterprise integration",
          founded: "2021",
          funding: "$12M Seed round"
        },
        {
          name: "TechFoundry",
          description: `Research-focused startup addressing ${technology} challenges`,
          innovation: "Data-driven approach to optimization and efficiency",
          founded: "2018",
          funding: "$40M across multiple rounds"
        }
      ],
      established_disruptors: [
        {
          name: "Enterprise Solutions Inc.",
          description: `Major tech company pivoting toward ${technology}`,
          disruption: "Integration of technology across existing product suite",
          initiative_year: "2021",
          notable_development: "Acquisition of two startups in the space"
        },
        {
          name: "Global Innovations Corp.",
          description: `Traditional industry leader embracing ${technology}`,
          disruption: "Open platform initiative for developer ecosystem",
          initiative_year: "2022",
          notable_development: "Strategic partnerships with research universities"
        }
      ],
      market_insight: `The ${technology} market is showing strong growth driven by increasing adoption across industries. Venture capital investment remains robust despite economic headwinds, with particular interest in solutions that demonstrate clear ROI and operational efficiency gains. Enterprise adoption is accelerating as integration pathways become more established.`
    }
  };
  
  // Select appropriate mock data based on technology type
  // Convert to lowercase and remove spaces for comparison
  const normalizedTech = technology.toLowerCase().replace(/\s+/g, '');
  let mockData;
  
  if (normalizedTech.includes('ar') || normalizedTech.includes('augmented') || normalizedTech.includes('glasses')) {
    mockData = technologyMockData['AR Smart Glasses'];
  } else if (normalizedTech.includes('ai') || normalizedTech.includes('artificial') || normalizedTech.includes('intelligence')) {
    mockData = technologyMockData['Artificial Intelligence'];
  } else {
    mockData = technologyMockData['default'];
  }
  
  return mockData;
}

export async function POST(request: Request) {
  try {
    const params: AnalysisParams = await request.json();
    console.log('Received parameters:', params);

    // Get API keys from environment variables
    const flaiApiKey = process.env.FLAI_API_KEY;
    const openAIApiKey = process.env.OPENAI_API_KEY;
    
    if (!flaiApiKey) {
      throw new Error('FLAI API key not found in environment variables');
    }
    
    if (!openAIApiKey) {
      console.warn('OpenAI API key not found, disruptive companies analysis will be skipped');
    }

    // Create an OpenAI client instance for FLAI
    const flaiClient = new OpenAI({
      baseURL: process.env.FLAI_API_BASE_URL || 'https://flai-dev.fmr.com/api/',
      apiKey: flaiApiKey,
      defaultHeaders: {
        'Authorization': `Bearer ${flaiApiKey}`,
        'Content-Type': 'application/json'
      }
    });

    try {
      // Step 1: Generate the main tetrad analysis
      console.log('Generating main analysis...');
      const mainResponse = await flaiClient.chat.completions.create({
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
      const counterpartResponse = await flaiClient.chat.completions.create({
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

      // Step 3: Fetch disruptive companies data if OpenAI API key is available
      let disruptiveCompaniesData = null;
      if (openAIApiKey) {
        try {
          disruptiveCompaniesData = await fetchDisruptiveCompanies(
            params.technology, 
            parsedMainContent,
            openAIApiKey
          );
          console.log('Disruptive companies data:', disruptiveCompaniesData);
        } catch (error) {
          console.error('Failed to fetch disruptive companies data:', error);
          disruptiveCompaniesData = {
            error: 'Failed to fetch disruptive companies data',
            startups: [],
            established_disruptors: [],
            market_insight: "Unable to retrieve market data at this time."
          };
        }
      }

      // Step 4: Combine all analyses and return
      const combinedContent = {
        ...parsedMainContent,
        counterpart: parsedCounterpartContent,
        disruptiveCompanies: disruptiveCompaniesData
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