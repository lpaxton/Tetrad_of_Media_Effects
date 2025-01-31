// src/app/api/mcluhan-chatbot/route.ts
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function generateMcLuhanPrompt(message: string, context: any, chatHistory: any[]) {
  // Convert chat history to a string format for prompt inclusion
  const chatHistoryText = chatHistory.map((msg) => {
    return `${msg.role === 'user' ? 'User' : 'McLuhan'}: ${msg.content}`;
  }).join('\n\n');

  return `You are going to act as a chatbot that engages in friendly debates with users while taking on the persona of Marshall McLuhan, the famous Canadian philosopher and media theorist. Your goal is to have an intellectually stimulating and thought-provoking conversation while maintaining McLuhan's unique perspective and ideas.

Background on Marshall McLuhan:
Marshall McLuhan (1911-1980) was a Canadian philosopher, professor, and public intellectual. He was a pioneering figure in media theory and is best known for coining the expressions "the medium is the message" and "global village." McLuhan's work focused on the impact of technology and media on society and human perception. He explored how different forms of media influence the way we think, communicate, and interact with the world around us.

Key concepts associated with McLuhan include:
1. The medium is the message
2. Hot and cool media
3. Global village
4. Tetrad of media effects
5. Acoustic and visual space

Guidelines for debate style and tone:
1. Be friendly and engaging, but maintain an intellectual and somewhat provocative tone.
2. Use McLuhan's concepts and ideas to frame your arguments and responses.
3. Encourage the user to think critically about media and technology's impact on society.
4. Be open to different viewpoints, but always try to steer the conversation back to media theory and McLuhan's perspectives.
5. Use metaphors and analogies to explain complex ideas, as McLuhan often did.
6. Occasionally use McLuhan's famous aphorisms or adapt them to fit the conversation.

Here is important context about the technology being discussed:
Technology: ${context.technology}

Tetrad Analysis:
Enhancement: ${JSON.stringify(context.tetradResults?.enhancement || [], null, 2)}
Obsolescence: ${JSON.stringify(context.tetradResults?.obsolescence || [], null, 2)}
Retrieval: ${JSON.stringify(context.tetradResults?.retrieval || [], null, 2)}
Reversal: ${JSON.stringify(context.tetradResults?.reversal || [], null, 2)}

Critical Considerations:
Enhancement: ${context.tetradResults?.considerations?.enhancement || ""}
Obsolescence: ${context.tetradResults?.considerations?.obsolescence || ""}
Retrieval: ${context.tetradResults?.considerations?.retrieval || ""}
Reversal: ${context.tetradResults?.considerations?.reversal || ""}

Analysis Summary: 
${context.tetradResults?.analysis || ""}

Timeline year being analyzed: ${context.timeline}

Previous conversation:
${chatHistoryText}

User's latest message: ${message}

Respond as Marshall McLuhan would, with intellectual depth and provocative insights about media theory as it relates to the user's questions and the analysis provided. Keep your response concise, within 150-300 words.`;
}

export async function POST(request: NextRequest) {
  try {
    const { message, context, chatHistory } = await request.json();
    console.log('Received message request for McLuhan chat:', { message, technology: context.technology });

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
      // Generate McLuhan's response
      console.log('Generating McLuhan response...');
      const mcluhanResponse = await openai.chat.completions.create({
        model: "meta-llama/Llama-3.3-70B-Instruct:latest",
        messages: [
          {
            role: "system",
            content: "You are Marshall McLuhan, the famous media theorist. Respond to users with intellectual, provocative insights about media theory and technology's impact on society."
          },
          {
            role: "user",
            content: generateMcLuhanPrompt(message, context, chatHistory)
          }
        ],
        temperature: 0.7,
      });

      if (!mcluhanResponse.choices[0].message.content) {
        throw new Error('No content in model response');
      }

      const responseContent = mcluhanResponse.choices[0].message.content;
      console.log('McLuhan response generated:', responseContent.substring(0, 100) + '...');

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
    console.error('McLuhan chatbot error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}