import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { SoftUICard, SoftUICardHeader, SoftUICardTitle, SoftUICardContent } from '../ui/card';
import { Loader2, Send, MessageSquare } from 'lucide-react';
import { AnalysisParams } from './types/types';
import { ExplorationResponse } from './types/types';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface McLuhanChatbotProps {
    technology: string;
    analysisResults: any;
    explorationResults: ExplorationResponse | null;
    deepDiveResponses: {
        [key: string]: { [key: number]: string };
    };
    timeline: number;
    messages: Message[];
    setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

const McLuhanChatbot: React.FC<McLuhanChatbotProps> = ({
    technology,
    analysisResults,
    explorationResults,
    deepDiveResponses,
    timeline,
    messages,
    setMessages
}) => {
    // Update initial welcome message if messages array is empty
    useEffect(() => {
        if (messages.length === 0) {
            setMessages([{
                role: 'assistant',
                content: `Hello! I'm Marshall McLuhan. I see you've been exploring the tetrad analysis of ${technology}. What aspects of this analysis would you like to discuss?`
            }]);
        }
    }, [technology, messages.length, setMessages]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom of messages whenever messages change
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const handleSendMessage = async () => {
        if (!inputMessage.trim()) return;

        // Add user message to chat
        const userMessage = { role: 'user' as const, content: inputMessage };
        setMessages(prev => [...prev, userMessage]);
        setInputMessage('');
        setIsLoading(true);

        try {
            // Prepare content for context
            const context = {
                technology,
                tetradResults: analysisResults?.content,
                explorationResults: explorationResults?.content,
                deepDiveResponses,
                timeline
            };

            const response = await fetch('/api/mcluhan-chatbot', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: inputMessage,
                    context,
                    chatHistory: messages
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to get response');
            }

            const data = await response.json();

            // Add McLuhan's response to chat
            setMessages(prev => [...prev, { role: 'assistant', content: data.content }]);

        } catch (error) {
            console.error('Chat error:', error);
            // Add error message
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I seem to be experiencing a technical difficulty. The medium has temporarily failed the message. Let's try again, shall we?"
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    return (
        <SoftUICard id="mcluhan-chat" >
            <SoftUICardHeader>
                <div className="flex items-center space-x-2">
                    <MessageSquare className="h-5 w-5" style={{ color: '#708de6' }} />
                    <SoftUICardTitle>Marshall McLuhan Chat</SoftUICardTitle>
                </div>
            </SoftUICardHeader>
            <SoftUICardContent>
                <div className="flex flex-col h-[500px]">
                    {/* Messages Container */}
                    <div className="flex-1 overflow-y-auto mb-4 pr-2" style={{
                        backgroundColor: '#e8e4d4',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        padding: '12px',
                        boxShadow: 'inset 1px 1px 3px rgba(0,0,0,0.1)'
                    }}>
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`mb-4 ${message.role === 'user' ? 'text-right' : 'text-left'}`}
                            >
                                <div
                                    className={`inline-block rounded-lg px-4 py-2 max-w-[80%]`}
                                    style={{
                                        backgroundColor: message.role === 'user'
                                            ? '#ffead0'
                                            : '#e8e8e8',
                                        color: message.role === 'user'
                                            ? '#ed7118'
                                            : '#64748b',
                                        boxShadow: message.role === 'user'
                                            ? '2px 2px 5px rgba(237, 137, 54, 0.2)'
                                            : '2px 2px 5px rgba(100, 116, 139, 0.2)'
                                    }}
                                >
                                    {message.role === 'assistant' && (
                                        <div className="font-medium mb-1" style={{ color: '#708de6' }}>
                                            Marshall McLuhan
                                        </div>
                                    )}
                                    <div className="whitespace-pre-wrap">
                                        {message.content}
                                    </div>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="flex items-center space-x-2">
                        <Input
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyDown={handleKeyPress}
                            placeholder="Ask Marshall McLuhan a question..."
                            disabled={isLoading}
                            className="flex-1"
                            style={{
                                backgroundColor: '#ddd9c6',
                                border: '1px solid',
                                borderRadius: '0px',
                                fontFamily: 'monospace',
                                minHeight: '50px',
                                boxShadow: '#9199a2 2px 2px 2px inset, #caba7b -2px -2px 11px inset',
                                padding: '12px',
                                color: '#64748b'
                            }}
                        />
                        <Button
                            onClick={handleSendMessage}
                            disabled={isLoading || !inputMessage.trim()}
                            className="inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                            style={{
                                color: '#64748b',
                                width: '50px',
                                height: '50px',
                                borderColor: '#e5e7eb',
                                background: 'rgb(224, 224, 224)',
                                boxShadow: '6px 6px 12px #b8b9be, -6px -6px 12px #ffffff'
                            }}
                        >
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Send className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                </div>
            </SoftUICardContent>
        </SoftUICard>
    );
};

export default McLuhanChatbot;