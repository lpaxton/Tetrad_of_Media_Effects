export interface AnalysisParams {
    technology: string;
    temperature: number;
    model: 'claude' | 'ollama';
    parameters?: {
      timeScope: number;    // 0-100: Immediate to Long-term effects
      scale: number;        // 0-100: Individual to Societal impact
      depth: number;        // 0-100: Surface-level to Deep philosophical
      timeline: number;     // Year for analysis (2024-2100)
    };
    isDeepAnalysis?: boolean;
  }
  
  export interface AnalysisResponse {
    content: string;
    error?: string;
  }
  
  export interface TetradSection {
    section: string;
    content: string;
    example?: string;
    questions?: string[];
  }
  
  export interface Exploration {
    section: string;
    example: string;
    questions: string;
  }
  
  export interface ExplorationSection {
    example: string;
    questions: string[];
  }
  
  export interface ExplorationContent {
    enhancement: ExplorationSection;
    obsolescence: ExplorationSection;
    retrieval: ExplorationSection;
    reversal: ExplorationSection;
  }
  
  export interface ExplorationResponse {
    content: ExplorationContent;
    error?: string;
  }
  
  interface CounterpartContent {
    limitations: string[];
    implications: string;
  }
  
  interface TetradCounterparts {
    enhancement: CounterpartContent;
    obsolescence: CounterpartContent;
    retrieval: CounterpartContent;
    reversal: CounterpartContent;
  }
  
  // Add these types to your types.ts file
  
  export type Company = {
    name: string;
    description: string;
    innovation?: string;
    disruption?: string;
    founded?: string;
    initiative_year?: string;
    funding?: string;
    notable_development?: string;
  };
  
  export type DisruptiveCompaniesData = {
    startups: Company[];
    established_disruptors: Company[];
    market_insight: string;
    error?: string;
  };
  
  // Update your AnalysisContent type to include disruptiveCompanies
  export interface AnalysisContent {
    enhancement: string[];
    obsolescence: string[];
    retrieval: string[];
    reversal: string[];
    considerations: {
      enhancement: string;
      obsolescence: string;
      retrieval: string;
      reversal: string;
    };
    counterpart?: {
      enhancement: {
        points: string[];
        consideration: string;
      };
      obsolescence: {
        points: string[];
        consideration: string;
      };
      retrieval: {
        points: string[];
        consideration: string;
      };
      reversal: {
        points: string[];
        consideration: string;
      };
    };
    analysis: string;
    confidence: number;
    disruptiveCompanies?: DisruptiveCompaniesData;
  }