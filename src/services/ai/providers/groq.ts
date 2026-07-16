import type { AIProvider, AICallOptions } from '../types';
import { handleAPIError } from '../types';

export const groqProvider: AIProvider = {
  id: 'groq',
  name: 'Groq',
  description: 'Ultra-fast inference — Llama 3.1, Mixtral',
  docsUrl: 'https://console.groq.com/keys',
  defaultModels: [
    { id: 'llama-3.1-70b-versatile', name: 'Llama 3.1 70B', contextWindow: 131072, recommended: true },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B (Fast)', contextWindow: 131072 },
    { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextWindow: 32768 },
    { id: 'gemma2-9b-it', name: 'Gemma 2 9B', contextWindow: 8192 },
  ],

  async call(options: AICallOptions): Promise<string> {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
