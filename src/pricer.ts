export interface PriceSuggestion {
  suggested: {
    low: number;
    mid: number;
    high: number;
    recommended: number;
  };
  reasoning: string;
  complexity: {
    score: number;
    factors: string[];
  };
  confidence: number;
}

const COMPLEXITY_KEYWORDS: Record<string, { weight: number; label: string }> = {
  tdd: { weight: 1, label: 'TDD methodology' },
  test: { weight: 1, label: 'Testing requirements' },
  deploy: { weight: 1, label: 'Deployment work' },
  ci: { weight: 2, label: 'CI/CD pipeline' },
  pipeline: { weight: 2, label: 'Pipeline configuration' },
  api: { weight: 1, label: 'API development' },
  database: { weight: 2, label: 'Database work' },
  auth: { weight: 2, label: 'Authentication/authorization' },
  frontend: { weight: 1, label: 'Frontend development' },
  react: { weight: 1, label: 'React framework' },
  design: { weight: 1, label: 'Design work' },
  integration: { weight: 1, label: 'Integration work' },
  security: { weight: 2, label: 'Security requirements' },
  payment: { weight: 2, label: 'Payment processing' },
  websocket: { weight: 1, label: 'WebSocket communication' },
  realtime: { weight: 1, label: 'Realtime functionality' },
};

function computeComplexity(description: string): { score: number; factors: string[] } {
  const lower = description.toLowerCase();
  const factors: string[] = [];
  let score = 3;

  for (const [keyword, { weight, label }] of Object.entries(COMPLEXITY_KEYWORDS)) {
    if (lower.includes(keyword)) {
      score += weight;
      factors.push(label);
    }
  }

  score = Math.min(score, 10);

  return { score, factors };
}

function computeConfidence(description: string): number {
  const length = description.length;
  // Longer descriptions give higher confidence
  // Map length 0 -> 0.3, length 200+ -> 0.95
  const raw = 0.3 + (Math.min(length, 200) / 200) * 0.65;
  return Math.round(raw * 100) / 100;
}

function buildReasoning(complexity: { score: number; factors: string[] }): string {
  if (complexity.factors.length === 0) {
    return `Base complexity task with score ${complexity.score}/10. No specific complexity factors detected.`;
  }

  const factorList = complexity.factors.join(', ');
  return `Complexity score ${complexity.score}/10 based on detected factors: ${factorList}.`;
}

export function suggestPrice(description: string): PriceSuggestion {
  const complexity = computeComplexity(description);
  const confidence = computeConfidence(description);

  const low = Math.round(complexity.score * 2);
  const mid = Math.round(complexity.score * 3);
  const high = Math.round(complexity.score * 5);
  const recommended = mid;

  const reasoning = buildReasoning(complexity);

  return {
    suggested: { low, mid, high, recommended },
    reasoning,
    complexity,
    confidence,
  };
}
