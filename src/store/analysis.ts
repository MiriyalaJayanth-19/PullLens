import { create } from 'zustand';
import type { AnalysisResult, AnalysisStatus, UIState, FileCategory, RiskLevel } from '@/types';

interface AnalysisStore {
  // State
  status: AnalysisStatus;
  result: AnalysisResult | null;
  error: string | null;
  progressMessage: string;
  currentPRKey: string | null;

  // UI State
  ui: UIState;

  // Actions
  setStatus: (status: AnalysisStatus, message?: string) => void;
  setResult: (result: AnalysisResult, cached?: boolean) => void;
  setError: (error: string) => void;
  clearError: () => void;
  reset: () => void;
  setPRKey: (key: string | null) => void;

  // UI Actions
  setActiveTab: (tab: UIState['activeTab']) => void;
  setActiveStoryStep: (step: number) => void;
  setSearch: (query: string) => void;
  setFilterCategory: (category: FileCategory | undefined) => void;
  setFilterRisk: (risk: RiskLevel | undefined) => void;
  setFilterLanguage: (lang: string | undefined) => void;
  setFilterReviewed: (reviewed: boolean | undefined) => void;
  setExpandedFile: (filename: string | undefined) => void;
}

const DEFAULT_UI: UIState = {
  status: 'idle',
  activeTab: 'summary',
  activeStoryStep: 0,
  searchQuery: '',
  filterCategory: undefined,
  filterRisk: undefined,
  filterLanguage: undefined,
  filterReviewed: undefined,
  expandedFileId: undefined,
};

export const useAnalysisStore = create<AnalysisStore>((set) => ({
  status: 'idle',
  result: null,
  error: null,
  progressMessage: '',
  currentPRKey: null,
  ui: DEFAULT_UI,

  setStatus: (status, message = '') =>
    set({ status, progressMessage: message, error: null }),

  setResult: (result, cached = false) =>
    set({
      result,
      status: cached ? 'cached' : 'complete',
      error: null,
      progressMessage: '',
    }),

  setError: (error) =>
    set({ error, status: 'error', progressMessage: '' }),

  clearError: () =>
    set({ error: null, status: 'idle' }),

  reset: () =>
    set({
      status: 'idle',
      result: null,
      error: null,
      progressMessage: '',
      ui: DEFAULT_UI,
    }),

  setPRKey: (key) =>
    set({ currentPRKey: key }),

  setActiveTab: (tab) =>
    set(state => ({ ui: { ...state.ui, activeTab: tab } })),

  setActiveStoryStep: (step) =>
    set(state => ({ ui: { ...state.ui, activeStoryStep: Math.max(0, step) } })),

  setSearch: (query) =>
    set(state => ({ ui: { ...state.ui, searchQuery: query } })),

  setFilterCategory: (category) =>
    set(state => ({ ui: { ...state.ui, filterCategory: category } })),

  setFilterRisk: (risk) =>
    set(state => ({ ui: { ...state.ui, filterRisk: risk } })),

  setFilterLanguage: (lang) =>
    set(state => ({ ui: { ...state.ui, filterLanguage: lang } })),

  setFilterReviewed: (reviewed) =>
    set(state => ({ ui: { ...state.ui, filterReviewed: reviewed } })),

  setExpandedFile: (filename) =>
    set(state => ({ ui: { ...state.ui, expandedFileId: filename } })),
}));
