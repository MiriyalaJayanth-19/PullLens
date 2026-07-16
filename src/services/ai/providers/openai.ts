import type { AIProvider, AICallOptions, AIModel } from '../types';
import { handleAPIError, parseJSON } from '../types';

export const openaiProvider: AIProvider = {
  id: 'openai',
  name: 'OpenAI',
  description: 'GPT-4o, GPT-4 Turbo',
  docsUrl: 'https://platform.openai.com/api-keys',
  defaultModels: [
    { id: 'gpt-4o', name: 'GPT-4o', contextWindow: 128000, costPer1kTokens: 0.005, recommended: true },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', contextWindow: 128000, costPer1kTokens: 0.00015 },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', contextWindow: 128000, costPer1kTokens: 0.01 },
    { id: 'o3-mini', name: 'o3-mini', contextWindow: 200000, costPer1kTokens: 0.0015 },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', contextWindow: 16385, costPer1kTokens: 0.0005 },
  ],

  async call(options: AICallOptions): Promise<string> {
    const endpoint = options.customEndpoint ?? 'https://api.openai.com/v1/chat/completions';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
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
      handleAPIError(error, 'OpenAI');
    }
  },

  async validateKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  },

  async listModels(apiKey: string): Promise<AIModel[]> {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const data = await response.json();
      const gptModels = (data.data as any[])
        .filter(m => m.id.startsWith('gpt') || m.id.startsWith('o3') || m.id.startsWith('o1'))
        .sort((a, b) => b.created - a.created)
        .slice(0, 10)
        .map(m => ({ id: m.id, name: m.id, contextWindow: 128000 }));
      return gptModels.length > 0 ? gptModels : openaiProvider.defaultModels;
    } catch {
      return openaiProvider.defaultModels;
    }
  },
};
