import type { PRContext, PRFile, LLMSettings } from '@/types';
import { truncateToTokenBudget } from '@/utils/token-estimator';
import { buildFallbackStorybook } from '@/services/analysis/storybook';

const SYSTEM_PROMPT = `You are PullLens, an expert code reviewer and software architect. Analyze GitHub Pull Requests and provide structured, actionable insights.

Your analysis must be precise, technically grounded, and directly useful to a developer performing a code review. Focus on:
- Business impact and architectural significance
- Risk identification and mitigation
- Code quality and best practices
- Security implications
- Performance considerations

Always respond with valid JSON matching the exact schema provided. Do not include markdown code fences in your response.`;

interface PRAnalysisSchema {
  summary: string;
  purpose: string;
  businessImpact: string;
  architecturalImpact: string;
  breakingChanges: string[];
  potentialRisks: string[];
  complexityScore: number; // 1-10
  estimatedReviewMinutes: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number; // 0-100
  fileInsights: Array<{
    filename: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskReasons: string[];
  }>;
  concerns: Array<{
    type: string;
    title: string;
    description: string;
    affectedFiles: string[];
    confidence: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    reasoning: string;
  }>;
  storybook?: {
    narrativeArc: string;
    steps: Array<{
      filename: string;
      role: string;
      chapterTitle: string;
      narrative: string;
      focusHint: string;
    }>;
  };
}

export function buildAnalysisPrompt(context: PRContext, settings: LLMSettings): string {
  const { metadata, files, commits, reviews } = context;

  // File summary (always included)
  const fileSummary = files
    .slice(0, 100) // Max 100 files in prompt
    .map(f => `  - ${f.filename} [${f.status}] +${f.additions}/-${f.deletions} lines`)
    .join('\n');

  // Diff content (optional, budget-constrained)
  let diffContent = '';
  if (settings.includeDiffs) {
    const budgetPerFile = Math.floor(settings.maxDiffLines / Math.min(files.length, 30));
    const diffs = files
      .filter(f => f.patch && f.riskLevel !== 'low') // Prioritize non-low risk
      .slice(0, 30)
      .map(f => {
        const lines = (f.patch ?? '').split('\n').slice(0, budgetPerFile);
        return `### ${f.filename}\n\`\`\`diff\n${lines.join('\n')}\n\`\`\``;
      })
      .join('\n\n');
    diffContent = diffs
      ? `\n## Key File Diffs (risk-prioritized)\n${diffs}\n`
      : '';
  }

  const commitMessages = commits
    .slice(0, 20)
    .map(c => `  - [${c.sha}] ${c.message} (${c.author})`)
    .join('\n');

  const reviewStatus = reviews.length > 0
    ? reviews.map(r => `  - ${r.author}: ${r.state}`).join('\n')
    : '  - No reviews yet';

  // Suggested topological reading order for Guided Storybook
  const localStorybook = buildFallbackStorybook(files, metadata.title);
  const readingOrderHint = localStorybook.steps
    .slice(0, 40)
    .map(s => {
      const deps = s.dependsOn.length > 0 ? ` (depends on: ${s.dependsOn.join(', ')})` : '';
      return `  ${s.stepNumber}. ${s.filename} [${s.role}]${deps}`;
    })
    .join('\n');

  const userPrompt = `Analyze this GitHub Pull Request and respond with a JSON object matching the schema below.

## PR Information
- **Title**: ${metadata.title}
- **Author**: ${metadata.author}
- **Repository**: ${metadata.repoOwner}/${metadata.repoName}
- **Branch**: ${metadata.headBranch} → ${metadata.baseBranch}
- **Status**: ${metadata.isDraft ? 'Draft' : 'Ready for Review'}
- **Labels**: ${metadata.labels.join(', ') || 'None'}
- **Stats**: +${metadata.additions} additions / -${metadata.deletions} deletions across ${metadata.changedFiles} files

## PR Description
${metadata.body || 'No description provided.'}

## Changed Files (${files.length} total)
${fileSummary}

## Suggested Topological Reading Order
${readingOrderHint}

## Recent Commits
${commitMessages}

## Review Status
${reviewStatus}
${diffContent}

## Required JSON Response Schema
\`\`\`json
{
  "summary": "2-3 sentence executive summary of what this PR does",
  "purpose": "The primary purpose and motivation for this change",
  "businessImpact": "Business impact — what this enables or fixes for end users",
  "architecturalImpact": "Architectural changes — new patterns, dependencies, or structural changes",
  "breakingChanges": ["Array of specific breaking changes, empty if none"],
  "potentialRisks": ["Array of potential risks or concerns the reviewer should check"],
  "complexityScore": 7,
  "estimatedReviewMinutes": 45,
  "riskLevel": "medium",
  "riskScore": 60,
  "fileInsights": [
    {
      "filename": "path/to/file.ts",
      "riskLevel": "high",
      "riskReasons": ["specific reason"]
    }
  ],
  "concerns": [
    {
      "type": "security",
      "title": "Short concern title",
      "description": "What the concern is",
      "affectedFiles": ["path/to/file.ts"],
      "confidence": 80,
      "severity": "high",
      "reasoning": "Detailed reasoning for this concern"
    }
  ],
  "storybook": {
    "narrativeArc": "1-2 sentence story explaining how this PR flows from foundation/schema to surface/UI/tests",
    "steps": [
      {
        "filename": "path/to/file.ts",
        "role": "schema|security|config|contract|core|integration|ui|test|docs",
        "chapterTitle": "Short punchy chapter title (3-6 words)",
        "narrative": "1-2 sentences explaining why the reviewer should read this file at this point in the story and how it connects to surrounding files",
        "focusHint": "Specific thing to verify in this file's diff"
      }
    ]
  }
}
\`\`\`

Respond ONLY with the JSON object. No markdown, no explanation outside the JSON.`;

  return truncateToTokenBudget(userPrompt, settings.maxTokens - 1000);
}

export function buildFileExplainerPrompt(
  file: PRFile,
  context: PRContext
): string {
  const patch = file.patch ?? '(no diff available)';

  return `Explain this file change in a GitHub Pull Request for a code reviewer.

## PR Context
- **PR Title**: ${context.metadata.title}
- **PR Purpose**: ${context.metadata.body?.slice(0, 500) ?? 'No description'}

## File: ${file.filename}
- **Status**: ${file.status}
- **Changes**: +${file.additions} / -${file.deletions} lines
- **Category**: ${file.category}
- **Risk Level**: ${file.riskLevel}

## Diff
\`\`\`diff
${patch.slice(0, 8000)}
\`\`\`

## Required JSON Response
\`\`\`json
{
  "whatChanged": "Clear explanation of what changed in this file",
  "whyItLikelyChanged": "Why this change was likely needed based on the PR context",
  "whatToReview": "What a reviewer should specifically focus on",
  "edgeCases": "Potential edge cases or scenarios to verify",
  "reviewQuestions": ["Question 1 to ask the author?", "Question 2?"]
}
\`\`\`

Respond ONLY with the JSON object.`;
}

export { SYSTEM_PROMPT };
export type { PRAnalysisSchema };
