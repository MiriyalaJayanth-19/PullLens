import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppSettings, LLMSettings } from '@/types';

const DEFAULT_LLM_SETTINGS: LLMSettings = {
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o',
  temperature: 0.2,
  maxTokens: 4096,
  includeDiffs: true,
  maxDiffLines: 200,
  cacheDurationHours: 24,
};

const DEFAULT_SETTINGS: AppSettings = {
  llm: DEFAULT_LLM_SETTINGS,
  onboardingComplete: false,
  panelPosition: 'right',
  panelWidth: 420,
  autoAnalyze: true,
  showReviewProgress: true,
  theme: 'light',
};

// Chrome Storage adapter for Zustand persist
const chromeStorageAdapter = {
  getItem: async (name: string): Promise<string | null> => {
    return new Promise(resolve => {
      chrome.storage.local.get(name, result => {
        resolve(result[name] ?? null);
      });
    });
  },
  setItem: async (name: string, value: string): Promise<void> => {
    return new Promise(resolve => {
      chrome.storage.local.set({ [name]: value }, resolve);
    });
  },
  removeItem: async (name: string): Promise<void> => {
    return new Promise(resolve => {
      chrome.storage.local.remove(name, resolve);
    });
  },
};

interface SettingsStore {
  settings: AppSettings;
  updateLLM: (updates: Partial<LLMSettings>) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  completeOnboarding: () => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,

      updateLLM: (updates) =>
        set(state => ({
          settings: {
            ...state.settings,
            llm: { ...state.settings.llm, ...updates },
          },
        })),

      updateSettings: (updates) =>
        set(state => ({
          settings: { ...state.settings, ...updates },
        })),

      completeOnboarding: () =>
        set(state => ({
          settings: { ...state.settings, onboardingComplete: true },
        })),

      reset: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'pulllens-settings',
      storage: createJSONStorage(() => chromeStorageAdapter),
    }
  )
);
