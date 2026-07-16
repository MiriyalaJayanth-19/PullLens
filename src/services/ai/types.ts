import type { LLMProvider } from '@/types';

export interface AIModel {
  id: string;
  name: string;
  contextWindow: number;
  costPer1kTokens?: number;
  recommended?: boolean;
}

export interface AICallOptions {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxOutputTokens: number;
  customEndpoint?: string;
}

export interface AIProvider {
  id: LLMProvider;
  name: string;
  description: string;
  docsUrl: string;
  defaultModels: AIModel[];
  call(options: AICallOptions): Promise<string>;
  validateKey(apiKey: string, customEndpoint?: string): Promise<boolean>;
  listModels?(apiKey: string): Promise<AIModel[]>;
}

export class AIError extends Error {
  constructor(
    message: string,
    public readonly code: 'rate_limit' | 'auth' | 'quota' | 'network' | 'invalid_response' | 'context_length' | 'unknown',
    public readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = 'AIError';
  }
}

export function parseJSON<T>(text: string): T {
  // Remove potential markdown code fences
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
  if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
  if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
  cleaned = cleaned.trim();

  // Find JSON object bounds
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    cleaned = cleaned.slice(start, end + 1);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new AIError(
      `Failed to parse AI response as JSON. Response: ${text.slice(0, 200)}`,
      'invalid_response'
    );
  }
}

export function handleAPIError(error: unknown, provider: string): never {
  if (error instanceof AIError) throw error;

  const msg = error instanceof Error ? error.message : String(error);

  if (msg.includes('401') || msg.includes('Unauthorized') || msg.includes('Invalid API Key')) {
    throw new AIError(`Invalid API key for ${provider}. Please check your settings.`, 'auth');
  }
  if (msg.includes('429') || msg.includes('rate limit') || msg.includes('Rate limit')) {
    throw new AIError(`Rate limit exceeded for ${provider}. Please wait and try again.`, 'rate_limit', 60000);
  }
  if (msg.includes('quota') || msg.includes('insufficient_quota')) {
    throw new AIError(`API quota exceeded for ${provider}. Check your billing.`, 'quota');
  }
  if (msg.includes('context_length') || msg.includes('maximum context') || msg.includes('too long')) {
    throw new AIError('Prompt too long for selected model. Try reducing diff content.', 'context_length');
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('ECONNREFUSED')) {
    throw new AIError(`Network error connecting to ${provider}. Check your connection.`, 'network');
  }

  throw new AIError(`${provider} error: ${msg}`, 'unknown');
}
