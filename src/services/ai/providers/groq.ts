import type { AIProvider, AICallOptions } from '../types';
import { handleAPIError } from '../types';

const DEPRECATED_MODEL_MAP: Record<string, string> = {
  'llama-3.1-70b-versatile': 'llama-3.3-70b-versatile',
  'mixtral-8x7b-32768': 'llama-3.3-70b-versatile',
  'gemma2-9b-it': 'llama-3.1-8b-instant',
};

export const groqProvider: AIProvider = {
  id: 'groq',
  name: 'Groq',
  description: 'Ultra-fast inference — Llama 3.3, GPT-OSS, Llama 3.1',
  docsUrl: 'https://console.groq.com/keys',
  defaultModels: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Versatile)', contextWindow: 131072, recommended: true },
    { id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B (Reasoning)', contextWindow: 131072 },
    { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B (Fast)', contextWindow: 131072 },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B (Instant)', contextWindow: 131072 },
  ],

  async call(options: AICallOptions): Promise<string> {
    const resolvedModel = DEPRECATED_MODEL_MAP[options.model] ?? options.model;
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: resolvedModel,
          messages: [
            { role: 'system', content: options.systemPrompt },
            { role: 'user', content: options.userPrompt },
          ],
          temperature: options.temperature,
          max_tokens: options.maxOutputTokens,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`${response.status}: ${err}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      handleAPIError(error, 'Groq');
    }
  },

  async validateKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
