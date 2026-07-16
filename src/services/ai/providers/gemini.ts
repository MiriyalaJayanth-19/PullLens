import type { AIProvider, AICallOptions } from '../types';
import { handleAPIError } from '../types';

export const geminiProvider: AIProvider = {
  id: 'gemini',
  name: 'Google Gemini',
  description: 'Gemini 1.5 Pro, Flash',
  docsUrl: 'https://aistudio.google.com/app/apikey',
  defaultModels: [
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', contextWindow: 1000000, costPer1kTokens: 0.00125, recommended: true },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', contextWindow: 1000000, costPer1kTokens: 0.000075 },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', contextWindow: 1000000, costPer1kTokens: 0.0001 },
    { id: 'gemini-1.0-pro', name: 'Gemini 1.0 Pro', contextWindow: 32760 },
  ],

  async call(options: AICallOptions): Promise<string> {
    const baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
    const url = `${baseUrl}/${options.model}:generateContent?key=${options.apiKey}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: options.systemPrompt }] },
          contents: [{ parts: [{ text: options.userPrompt }], role: 'user' }],
          generationConfig: {
            temperature: options.temperature,
            maxOutputTokens: options.maxOutputTokens,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`${response.status}: ${err}`);
      }

      const data = await response.json();
      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      handleAPIError(error, 'Gemini');
    }
  },

  async validateKey(apiKey: string): Promise<boolean> {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
      const response = await fetch(url);
      return response.ok;
    } catch {
      return false;
    }
  },
};
