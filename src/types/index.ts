// ─── Global Types for PullLens ───────────────────────────────────────────────

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type FileCategory =
  | 'frontend'
  | 'backend'
  | 'database'
  | 'infrastructure'
  | 'configuration'
  | 'tests'
  | 'documentation'
  | 'security'
  | 'dependencies'
  | 'unknown';

export type LLMProvider =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'custom';

// ─── GitHub Types ─────────────────────────────────────────────────────────────

export interface PRMetadata {
  number: number;
  title: string;
  body: string;
  state: string;
  isDraft: boolean;
  headSha: string;
  baseBranch: string;
  headBranch: string;
  author: string;
  authorAvatar: string;
  createdAt: string;
  updatedAt: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  labels: string[];
  reviewers: string[];
  assignees: string[];
  mergeStatus: string;
  htmlUrl: string;
  repoOwner: string;
  repoName: string;
}

export interface PRFile {
  filename: string;
  status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied' | 'changed' | 'unchanged';
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
  previousFilename?: string;
  blobUrl: string;
  // Enriched by analysis engine
  category: FileCategory;
  riskLevel: RiskLevel;
  riskReasons: string[];
  extension: string;
  directory: string;
  reviewPriority: number; // 1 = highest
  isViewed: boolean;
}

export interface PRCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
}

export interface PRReview {
  author: string;
  state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED' | 'PENDING';
  submittedAt: string;
  body: string;
}

export interface PRContext {
  metadata: PRMetadata;
  files: PRFile[];
  commits: PRCommit[];
  reviews: PRReview[];
  collectedAt: number;
  tokenEstimate: number;
}

// ─── Analysis Types ───────────────────────────────────────────────────────────

export interface ReviewConcern {
  id: string;
  type:
    | 'missing-validation'
    | 'error-handling'
    | 'null-safety'
    | 'race-condition'
    | 'performance'
    | 'missing-tests'
    | 'breaking-change'
    | 'dependency-upgrade'
    | 'config-change'
    | 'sql-change'
    | 'security'
    | 'general';
  title: string;
  description: string;
  affectedFiles: string[];
  confidence: number; // 0–100
  severity: RiskLevel;
  reasoning: string;
  isAiGenerated: boolean;
}

export interface FileExplanation {
  filename: string;
  whatChanged: string;
  whyItLikelyChanged: string;
  whatToReview: string;
  edgeCases: string;
  reviewQuestions: string[];
  generatedAt: number;
}

export type StoryRole =
  | 'schema'
  | 'security'
  | 'config'
  | 'contract'
  | 'core'
  | 'integration'
  | 'ui'
  | 'test'
  | 'docs';

export interface StorybookStep {
  stepNumber: number;
  filename: string;
  role: StoryRole;
  chapterTitle: string;
  narrative: string;
  focusHint: string;
  dependsOn: string[];
  usedBy: string[];
}

export interface StorybookPlan {
  narrativeArc: string;
  steps: StorybookStep[];
}

export interface AnalysisResult {
  // Executive Summary
  summary: string;
  purpose: string;
  businessImpact: string;
  architecturalImpact: string;
  breakingChanges: string[];
  potentialRisks: string[];

  // Scores
  complexityScore: number; // 1–10
  estimatedReviewMinutes: number;
  riskLevel: RiskLevel;
  riskScore: number; // 0–100

  // Files (enriched)
  files: PRFile[];

  // Concerns
  concerns: ReviewConcern[];

  // Guided Reading Storybook
  storybook?: StorybookPlan;

  // Cache metadata
  prNumber: number;
  headSha: string;
  generatedAt: number;
  provider: LLMProvider;
  model: string;
}

// ─── Settings Types ───────────────────────────────────────────────────────────

export interface LLMSettings {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  customEndpoint?: string;
  customModelName?: string;
  temperature: number;
  maxTokens: number;
  includeDiffs: boolean;
  maxDiffLines: number;
  cacheDurationHours: number;
  githubPat?: string;
}

export interface AppSettings {
  llm: LLMSettings;
  onboardingComplete: boolean;
  panelPosition: 'right' | 'bottom';
  panelWidth: number;
  autoAnalyze: boolean;
  showReviewProgress: boolean;
  theme: 'auto' | 'light' | 'dark';
}

// ─── UI State Types ───────────────────────────────────────────────────────────

export type AnalysisStatus =
  | 'idle'
  | 'collecting'
  | 'analyzing'
  | 'complete'
  | 'error'
  | 'cached';

export interface UIState {
  status: AnalysisStatus;
  error?: string;
  activeTab: 'summary' | 'story' | 'files' | 'concerns';
  activeStoryStep: number;
  searchQuery: string;
  filterCategory?: FileCategory;
  filterRisk?: RiskLevel;
  filterLanguage?: string;
  filterReviewed?: boolean;
  expandedFileId?: string;
}

export interface FileReviewProgress {
  filename: string;
  reviewed: boolean;
  reviewedAt?: number;
  notes?: string;
}

export interface PRReviewProgress {
  key: string; // owner/repo/pull/number
  files: Record<string, FileReviewProgress>;
  lastVisited: number;
}
