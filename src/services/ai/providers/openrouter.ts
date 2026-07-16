import type { AIProvider, AICallOptions, AIModel } from '../types';
import { handleAPIError } from '../types';

export const openrouterProvider: AIProvider = {
  id: 'openrouter',
  name: 'OpenRouter',
  description: 'Ollama, LM Studio, vLLM',
  docsUrl: 'https://github.com/jm/pulllens#custom-providers',
  defaultModels: [
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', contextWindow: 200000, costPer1kTokens: 0.003, recommended: true },
    { id: 'openai/gpt-4o', name: 'GPT-4o', contextWindow: 128000, costPer1kTokens: 0.005 },
    { id: 'google/gemini-pro-1.5', name: 'Gemini 1.5 Pro', contextWindow: 1000000, costPer1kTokens: 0.00125 },
    { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', contextWindow: 131072 },
    { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1', contextWindow: 64000 },
  ],

  async call(options: AICallOptions): Promise<string> {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.apiKey}`,
          'HTTP-Referer': 'https://github.com',
          'X-Title': 'PullLens',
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
      handleAPIError(error, 'OpenRouter');
    }
  },

  async validateKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  },

  async listModels(apiKey: string): Promise<AIModel[]> {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const data = await response.json();
      return (data.data as any[]).slice(0, 50).map(m => ({
        id: m.id,
        name: m.name ?? m.id,
        contextWindow: m.context_length ?? 8192,
        costPer1kTokens: m.pricing?.prompt ? parseFloat(m.pricing.prompt) * 1000 : undefined,
      }));
    } catch {
      return openrouterProvider.defaultModels;
    }
  },
};

export const customProvider: AIProvider = {
  id: 'custom',
  name: 'Custom Endpoint',
  description: 'Any OpenAI-compatible API endpoint',
  docsUrl: 'https://platform.openai.com/docs/api-reference',
  defaultModels: [
    { id: 'custom-model', name: 'Custom Model', contextWindow: 128000 },
  ],

  async call(options: AICallOptions): Promise<string> {
    const endpoint = options.customEndpoint ?? 'http://localhost:11434/v1/chat/completions';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(options.apiKey ? { Authorization: `Bearer ${options.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: options.model,
          messages: [
            { role: 'system', content: options.systemPrompt },
            { role: 'user', content: options.userPrompt },
          ],
          temperature: options.temperature,
          max_tokens: options.maxOutputTokens,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`${response.status}: ${err}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      handleAPIError(error, 'Custom Endpoint');
    }
  },

  async validateKey(_apiKey: string, customEndpoint?: string): Promise<boolean> {
    try {
      const url = customEndpoint?.replace('/chat/completions', '/models') ?? 'http://localhost:11434/v1/models';
      const response = await fetch(url);
      return response.ok;
    } catch {
      return false;
    }
  },
};
