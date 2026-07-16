import type { PRContext, ReviewConcern, RiskLevel } from '@/types';

interface ConcernPattern {
  id: string;
  type: ReviewConcern['type'];
  title: string;
  pattern: RegExp;
  description: string;
  confidence: number;
  severity: RiskLevel;
}

const DIFF_PATTERNS: ConcernPattern[] = [
  // Missing validation
  {
    id: 'mv-1', type: 'missing-validation', title: 'Missing Input Validation',
    pattern: /\+.*(?:req\.body|request\.body|params\.|query\.)(?!.*(?:validate|schema|zod|yup|joi|assert))/i,
    description: 'Request body or params used without apparent validation schema.',
    confidence: 65, severity: 'medium',
  },
  // Missing error handling
  {
    id: 'eh-1', type: 'error-handling', title: 'Unhandled Promise Rejection',
    pattern: /\+.*(?:await\s+\w+\(|\.then\()(?!\s*\/\/.*error)(?!.*catch)/i,
    description: 'Async operation found without visible error handling in the surrounding diff.',
    confidence: 55, severity: 'medium',
  },
  {
    id: 'eh-2', type: 'error-handling', title: 'Empty Catch Block',
    pattern: /\+.*catch\s*\([^)]*\)\s*\{\s*\}/,
    description: 'Catch block appears to silently swallow errors.',
    confidence: 85, severity: 'high',
  },
  // Null safety
  {
    id: 'ns-1', type: 'null-safety', title: 'Potential Null Dereference',
    pattern: /\+.*\w+\.\w+(?!\?)\s*(?:\.\w+|\[)/,
    description: 'Property access chain without optional chaining may throw on null/undefined.',
    confidence: 45, severity: 'low',
  },
  // Race conditions
  {
    id: 'rc-1', type: 'race-condition', title: 'Potential Race Condition',
    pattern: /\+.*(?:setTimeout|setInterval|Promise\.all|async).*(?:state|setState|store\.set)/i,
    description: 'Async operations modifying shared state — verify no race condition.',
    confidence: 50, severity: 'medium',
  },
  // Performance
  {
    id: 'perf-1', type: 'performance', title: 'N+1 Query Pattern',
    pattern: /\+.*(?:for|forEach|map|filter).*(?:await|\.query|\.find|\.get)/i,
    description: 'Loop with async DB/API call may cause N+1 performance issue.',
    confidence: 60, severity: 'high',
  },
  {
    id: 'perf-2', type: 'performance', title: 'Missing Index Hint',
    pattern: /\+.*SELECT.*WHERE(?!.*INDEX)/i,
    description: 'SQL SELECT without index hint — verify query plan.',
    confidence: 40, severity: 'medium',
  },
  // Security
  {
    id: 'sec-1', type: 'security', title: 'SQL Injection Risk',
    pattern: /\+.*(?:f"|f'|`|string interpolation|\.format|%s|string\.concat).*(?:SELECT|INSERT|UPDATE|DELETE|WHERE)/i,
    description: 'String interpolation in SQL query — use parameterized queries.',
    confidence: 75, severity: 'critical',
  },
  {
    id: 'sec-2', type: 'security', title: 'Hardcoded Secret Detected',
    pattern: /\+.*(?:api.?key|secret|password|token|credential)\s*=\s*["'][^"']{8,}/i,
    description: 'Potential hardcoded secret or credential in source code.',
    confidence: 80, severity: 'critical',
  },
  {
    id: 'sec-3', type: 'security', title: 'XSS Risk — dangerouslySetInnerHTML',
    pattern: /\+.*dangerouslySetInnerHTML/,
    description: 'React dangerouslySetInnerHTML — verify content is sanitized.',
    confidence: 70, severity: 'high',
  },
  // Breaking changes
  {
    id: 'bc-1', type: 'breaking-change', title: 'API Route Removed or Renamed',
    pattern: /^-.*(?:app\.\w+\(|router\.\w+\(|@(?:Get|Post|Put|Delete|Patch|Route))/m,
    description: 'An API route appears to have been removed or renamed.',
    confidence: 70, severity: 'high',
  },
  // Missing tests
  {
    id: 'mt-1', type: 'missing-tests', title: 'No Test Coverage for New Function',
    pattern: /\+.*(?:export\s+(?:async\s+)?function|export\s+const\s+\w+\s*=\s*(?:async\s+)?\()/,
    description: 'New exported function detected — verify test coverage exists.',
    confidence: 45, severity: 'low',
  },
];

export function detectConcernsFromDiffs(context: PRContext): ReviewConcern[] {
  const concerns: ReviewConcern[] = [];
  const seenTitles = new Set<string>();

  for (const file of context.files) {
    if (!file.patch) continue;

    for (const pattern of DIFF_PATTERNS) {
      if (pattern.pattern.test(file.patch)) {
        const key = `${pattern.id}::${file.filename}`;
        if (seenTitles.has(key)) continue;
        seenTitles.add(key);

        // Check if there's already a concern of this type for this file
        const existing = concerns.find(
          c => c.type === pattern.type && c.affectedFiles.includes(file.filename)
        );
        if (existing) continue;

        concerns.push({
          id: `${pattern.id}-${file.filename}`,
          type: pattern.type,
          title: pattern.title,
          description: pattern.description,
          affectedFiles: [file.filename],
          confidence: pattern.confidence,
          severity: pattern.severity,
          reasoning: `Pattern detected in ${file.filename} diff.`,
          isAiGenerated: false,
        });
      }
    }
  }

  // Sort by severity then confidence
  const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return concerns.sort((a, b) => {
    const sev = order[a.severity] - order[b.severity];
    if (sev !== 0) return sev;
    return b.confidence - a.confidence;
  });
}
