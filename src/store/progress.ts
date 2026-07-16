import { create } from 'zustand';
import {
  getReviewProgress,
  markFileReviewed as markFileReviewedDB,
} from '@/services/cache/idb-cache';

interface ProgressStore {
  prKey: string | null;
  reviewedFiles: Record<string, boolean>;
  isLoaded: boolean;

  // Actions
  loadProgress: (prKey: string) => Promise<void>;
  toggleFileReviewed: (filename: string) => Promise<void>;
  markAllReviewed: (filenames: string[]) => Promise<void>;
  clearProgress: () => void;

  // Selectors
  getReviewedCount: () => number;
  isFileReviewed: (filename: string) => boolean;
}

export const useProgressStore = create<ProgressStore>((set, get) => ({
  prKey: null,
  reviewedFiles: {},
  isLoaded: false,

  loadProgress: async (prKey: string) => {
    const progress = await getReviewProgress(prKey);
    const reviewedFiles: Record<string, boolean> = {};
    if (progress) {
      for (const [filename, data] of Object.entries(progress.files)) {
        reviewedFiles[filename] = data.reviewed;
      }
    }
    set({ prKey, reviewedFiles, isLoaded: true });
  },

  toggleFileReviewed: async (filename: string) => {
    const { prKey, reviewedFiles } = get();
    if (!prKey) return;

    const current = reviewedFiles[filename] ?? false;
    const newState = !current;

    set(state => ({
      reviewedFiles: { ...state.reviewedFiles, [filename]: newState },
    }));

    await markFileReviewedDB(prKey, filename, newState);
  },

  markAllReviewed: async (filenames: string[]) => {
    const { prKey } = get();
    if (!prKey) return;

    const updates: Record<string, boolean> = {};
    for (const f of filenames) updates[f] = true;
    set(state => ({ reviewedFiles: { ...state.reviewedFiles, ...updates } }));

    await Promise.all(filenames.map(f => markFileReviewedDB(prKey, f, true)));
  },

  clearProgress: () => set({ prKey: null, reviewedFiles: {}, isLoaded: false }),

  getReviewedCount: () => Object.values(get().reviewedFiles).filter(Boolean).length,
  isFileReviewed: (filename: string) => get().reviewedFiles[filename] ?? false,
}));
