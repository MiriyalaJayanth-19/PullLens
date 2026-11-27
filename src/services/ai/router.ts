import type { LLMProvider, PRContext, PRFile, AnalysisResult, FileExplanation, LLMSettings } from '@/types';
import type { AIProvider } from './types';
import { parseJSON, AIError } from './types';
import { openaiProvider } from './providers/openai';
import { anthropicProvider } from './providers/anthropic';
import { geminiProvider } from './providers/gemini';
import { groqProvider } from './providers/groq';
import { openrouterProvider, customProvider } from './providers/openrouter';
import {
  buildAnalysisPrompt,
  buildFileExplainerPrompt,
  SYSTEM_PROMPT,
  type PRAnalysisSchema,
} from './prompt-builder';
import { enrichFiles } from '../analysis/categorizer';
import { detectConcernsFromDiffs } from '../analysis/concern-detector';
import { mergeAIStorybook } from '../analysis/storybook';

const PROVIDERS: Record<LLMProvider, AIProvider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
  gemini: geminiProvider,
  groq: groqProvider,
  openrouter: openrouterProvider,
  custom: customProvider,
};

export function getProvider(id: LLMProvider): AIProvider {
  return PROVIDERS[id];
}

export function getAllProviders(): AIProvider[] {
  return Object.values(PROVIDERS);
}

// ─── Analyze PR ───────────────────────────────────────────────────────────────

export async function analyzePR(
  context: PRContext,
  settings: LLMSettings,
  onProgress?: (stage: string) => void
): Promise<AnalysisResult> {
  const provider = getProvider(settings.provider);

  // Step 1: Local pre-analysis (instant, no AI needed)
  onProgress?.('Running local analysis...');
  const enrichedFiles = enrichFiles(context.files);
  const localConcerns = detectConcernsFromDiffs({ ...context, files: enrichedFiles });

  // Step 2: AI analysis
  onProgress?.('Sending to AI...');
  const userPrompt = buildAnalysisPrompt({ ...context, files: enrichedFiles }, settings);

  let rawResponse: string;
  try {
    rawResponse = await provider.call({
      apiKey: settings.apiKey,
      model: settings.model,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt,
      temperature: settings.temperature,
      maxOutputTokens: settings.maxTokens,
      customEndpoint: settings.customEndpoint,
    });
  } catch (error) {
    // If AI fails, return a partial result using only local analysis
    if (error instanceof AIError) throw error;
    throw new AIError(`AI call failed: ${error}`, 'unknown');
  }

  onProgress?.('Parsing results...');
  const aiResult = parseJSON<PRAnalysisSchema>(rawResponse);

  // Step 3: Merge AI file insights with locally enriched files
  const finalFiles = enrichedFiles.map(file => {
    const aiInsight = aiResult.fileInsights?.find(f => f.filename === file.filename);
    if (aiInsight) {
      return {
        ...file,
        riskLevel: aiInsight.riskLevel ?? file.riskLevel,
        riskReasons: [...new Set([...file.riskReasons, ...(aiInsight.riskReasons ?? [])])],
      };
    }
    return file;
  });

  // Step 4: Merge AI concerns with local concerns (dedup by title+file)
  const aiConcerns = (aiResult.concerns ?? []).map((c, i) => ({
    id: `ai-${i}`,
    type: (c.type as any) ?? 'general',
    title: c.title,
    description: c.description,
    affectedFiles: c.affectedFiles ?? [],
    confidence: c.confidence ?? 70,
    severity: (c.severity as any) ?? 'medium',
    reasoning: c.reasoning,
    isAiGenerated: true,
  }));

  const allConcerns = [...aiConcerns, ...localConcerns].reduce((acc, concern) => {
    const isDuplicate = acc.some(
      c => c.title === concern.title && JSON.stringify(c.affectedFiles) === JSON.stringify(concern.affectedFiles)
    );
    if (!isDuplicate) acc.push(concern);
    return acc;
  }, [] as typeof aiConcerns);

  const storybook = mergeAIStorybook(aiResult.storybook, finalFiles, context.metadata.title);

  return {
    summary: aiResult.summary ?? '',
    purpose: aiResult.purpose ?? '',
    businessImpact: aiResult.businessImpact ?? '',
    architecturalImpact: aiResult.architecturalImpact ?? '',
    breakingChanges: aiResult.breakingChanges ?? [],
    potentialRisks: aiResult.potentialRisks ?? [],
    complexityScore: Math.max(1, Math.min(10, aiResult.complexityScore ?? 5)),
    estimatedReviewMinutes: Math.max(5, aiResult.estimatedReviewMinutes ?? 30),
    riskLevel: aiResult.riskLevel ?? 'medium',
    riskScore: Math.max(0, Math.min(100, aiResult.riskScore ?? 50)),
    files: finalFiles,
    concerns: allConcerns,
    storybook,
    prNumber: context.metadata.number,
    headSha: context.metadata.headSha,
    generatedAt: Date.now(),
    provider: settings.provider,
    model: settings.model,
  };
}

// ─── Explain File ─────────────────────────────────────────────────────────────

export async function explainFile(
  file: PRFile,
  context: PRContext,
  settings: LLMSettings
): Promise<FileExplanation> {
  const provider = getProvider(settings.provider);
  const userPrompt = buildFileExplainerPrompt(file, context);

  const rawResponse = await provider.call({
    apiKey: settings.apiKey,
    model: settings.model,
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.3,
    maxOutputTokens: 1500,
    customEndpoint: settings.customEndpoint,
  });

  const parsed = parseJSON<Omit<FileExplanation, 'filename' | 'generatedAt'>>(rawResponse);

  return {
    filename: file.filename,
    whatChanged: parsed.whatChanged ?? '',
    whyItLikelyChanged: parsed.whyItLikelyChanged ?? '',
    whatToReview: parsed.whatToReview ?? '',
    edgeCases: parsed.edgeCases ?? '',
    reviewQuestions: parsed.reviewQuestions ?? [],
    generatedAt: Date.now(),
  };
}

// ─── Validate API Key ─────────────────────────────────────────────────────────

export async function validateAPIKey(
  provider: LLMProvider,
  apiKey: string,
  customEndpoint?: string
): Promise<boolean> {
  return getProvider(provider).validateKey(apiKey, customEndpoint);
}

export type { AIProvider };
