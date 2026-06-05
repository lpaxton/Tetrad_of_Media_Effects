/**
 * JSON Schemas for Anthropic structured outputs.
 *
 * These constrain Claude's responses so the returned text is always valid JSON
 * in the exact shape the UI expects. Note the structured-output format does not
 * support array length constraints (minItems/maxItems) — the prompts ask for the
 * desired number of items instead.
 */

const stringArray = { type: 'array', items: { type: 'string' } } as const;

const considerations = {
  type: 'object',
  additionalProperties: false,
  properties: {
    enhancement: { type: 'string' },
    obsolescence: { type: 'string' },
    retrieval: { type: 'string' },
    reversal: { type: 'string' },
  },
  required: ['enhancement', 'obsolescence', 'retrieval', 'reversal'],
} as const;

export const TETRAD_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    enhancement: stringArray,
    obsolescence: stringArray,
    retrieval: stringArray,
    reversal: stringArray,
    considerations,
    analysis: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: [
    'enhancement',
    'obsolescence',
    'retrieval',
    'reversal',
    'considerations',
    'analysis',
    'confidence',
  ],
};

const counterpartQuadrant = {
  type: 'object',
  additionalProperties: false,
  properties: {
    points: stringArray,
    consideration: { type: 'string' },
  },
  required: ['points', 'consideration'],
} as const;

export const COUNTERPART_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    enhancement: counterpartQuadrant,
    obsolescence: counterpartQuadrant,
    retrieval: counterpartQuadrant,
    reversal: counterpartQuadrant,
  },
  required: ['enhancement', 'obsolescence', 'retrieval', 'reversal'],
};

const company = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    innovation: { type: 'string' },
    disruption: { type: 'string' },
    founded: { type: 'string' },
    initiative_year: { type: 'string' },
    funding: { type: 'string' },
    notable_development: { type: 'string' },
  },
  required: ['name', 'description'],
} as const;

export const DISRUPTIVE_COMPANIES_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    startups: { type: 'array', items: company },
    established_disruptors: { type: 'array', items: company },
    market_insight: { type: 'string' },
  },
  required: ['startups', 'established_disruptors', 'market_insight'],
};

/** Exploration: example + questions per quadrant. */
const explorationQuadrant = {
  type: 'object',
  additionalProperties: false,
  properties: {
    example: { type: 'string' },
    questions: { type: 'array', items: { type: 'string' } },
  },
  required: ['example', 'questions'],
} as const;

export const EXPLORATION_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    enhancement: explorationQuadrant,
    obsolescence: explorationQuadrant,
    retrieval: explorationQuadrant,
    reversal: explorationQuadrant,
  },
  required: ['enhancement', 'obsolescence', 'retrieval', 'reversal'],
};
