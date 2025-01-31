import React, { useState, useEffect } from 'react';
import { SoftUICard, SoftUICardHeader, SoftUICardTitle, SoftUICardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Loader2, Lightbulb } from 'lucide-react';
import { Alert, AlertDescription } from '../ui/alert';
import ReactMarkdown from 'react-markdown';

interface ProductIdeasProps {
  technology: string;
  analysisResults: any;
  timeline: number;
  savedIdeas: string | null;
  setSavedIdeas: React.Dispatch<React.SetStateAction<string | null>>;
  autoGenerate: boolean;
}

const ProductIdeas: React.FC<ProductIdeasProps> = ({
  technology,
  analysisResults,
  timeline,
  savedIdeas,
  setSavedIdeas,
  autoGenerate
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Use effect to automatically generate ideas when component mounts
  useEffect(() => {
    if (autoGenerate && !savedIdeas && !isLoading) {
      generateProductIdeas();
    }
  }, []);

  const generateProductIdeas = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/product-ideas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          technology,
          tetradResults: analysisResults.content,
          timeline
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(errorData.error || 'Failed to generate product ideas');
      }

      const data = await response.json();
      setSavedIdeas(data.content);

    } catch (err) {
      console.error('Product ideas generation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate product ideas');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SoftUICard id="product-ideas" style={{
      
    
    
    
      backgroundColor: '#e0e0e0',
      border: '1px solid #9d9d9d',
      padding: '20px',
      margin: '20px 0',
      minHeight: '60px',
      boxShadow: '8px 8px 16px #bebebe,-8px -8px 16px #ffffff'
    }}>
      <SoftUICardHeader>
        <div className="flex items-center space-x-2">
          <Lightbulb className="h-5 w-5" style={{ color: '#708de6' }} />
          <SoftUICardTitle style={{ textAlign: "left", fontSize:"27px", margin:"0px 30px 30px 0px", padding:"20px 30px 0px 0px", width:"470px", borderBottom:"5px solid #e2c75f" }}>Product Ideas Inspired by McLuhan</SoftUICardTitle>
        </div>
      </SoftUICardHeader>
      <SoftUICardContent>
        {isLoading ? (
          <div className="flex justify-center items-center py-12" style={{
      
    
    
    
            backgroundColor: 'rgb(221, 217, 198)',
            border: '1px solid #9d9d9d',
            padding: '20px',
            margin: '20px 0',
            minHeight: '60px',
            boxShadow: 'rgb(145, 153, 162) 2px 2px 2px inset, rgb(202, 186, 123) -2px -2px 11px inset'
          }}>
            <div className="text-center">
              <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" style={{ color: '#708de6' }} />
              <p className="text-muted-foreground" style={{fontFamily:'RobotoMono-Regular'}}>
                Applying McLuhan's tetrad analysis to generate innovative product ideas...
              </p>
            </div>
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : savedIdeas ? (
          <div className="space-y-6">
            <div 
              style={{
                backgroundColor: '#e8e4d4',
                border: '1px solid #ccc',
                borderRadius: '0px',
                padding: '16px',
                marginBottom: '20px',
                boxShadow: 'rgb(145, 153, 162) 2px 2px 2px inset, rgb(202, 186, 123) -2px -2px 11px inset'
              }}
            >
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown
                  components={{
                    strong: ({ node, ...props }) => (
                      <span style={{ color: '#ed7118' }} {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3 className="text-lg font-medium mb-2" style={{ color: '#ed7118' }} {...props} />
                    ),
                    p: ({ node, ...props }) => (
                      <p className="text-muted-foreground mb-4" {...props} />
                    )
                  }}
                >
                  {savedIdeas}
                </ReactMarkdown>
              </div>
            </div>

            <div className="flex justify-center mt-6">
              <Button
                onClick={() => {
                  setSavedIdeas(null);
                  generateProductIdeas();
                }}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 w-full md:w-auto"
                style={{ 
                  color: '#64748b', 
                  borderColor: "#e5e7eb",
                  background: 'rgb(224, 224, 224)',
                  boxShadow: '6px 6px 12px #b8b9be, -6px -6px 12px #ffffff'
                }}
              >
                Generate New Ideas
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No product ideas have been generated yet.</p>
          </div>
        )}
      </SoftUICardContent>
    </SoftUICard>
  );
};

export default ProductIdeas;