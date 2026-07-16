import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { AnalysisResult, FileExplanation, PRReviewProgress } from '@/types';

interface PullLensDB extends DBSchema {
  analyses: {
    key: string; // `${owner}/${repo}/pull/${number}@${headSha}`
    value: AnalysisResult & { cachedAt: number };
    indexes: { 'by-pr': string };
  };
  explanations: {
    key: string; // `${prKey}::${filename}`
    value: FileExplanation & { cachedAt: number };
  };
  progress: {
    key: string; // `${owner}/${repo}/pull/${number}`
    value: PRReviewProgress;
  };
}

let db: IDBPDatabase<PullLensDB> | null = null;

async function getDB(): Promise<IDBPDatabase<PullLensDB>> {
  if (db) return db;
  db = await openDB<PullLensDB>('pulllens', 1, {
    upgrade(database) {
      // Analyses cache
      const analysisStore = database.createObjectStore('analyses', { keyPath: 'cacheKey' as any });
      analysisStore.createIndex('by-pr', 'prNumber');

      // File explanations cache
      database.createObjectStore('explanations', { keyPath: 'cacheKey' as any });

      // Review progress
      database.createObjectStore('progress', { keyPath: 'key' });
    },
  });
  return db;
}

// ─── Analysis Cache ───────────────────────────────────────────────────────────

export async function getCachedAnalysis(
  cacheKey: string,
  maxAgeHours: number
): Promise<AnalysisResult | null> {
  const database = await getDB();
  const record = await database.get('analyses', cacheKey);
  if (!record) return null;

  const ageMs = Date.now() - record.cachedAt;
  const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
  if (ageMs > maxAgeMs) {
    await database.delete('analyses', cacheKey);
    return null;
  }

  const { cachedAt, ...analysis } = record;
  return analysis as unknown as AnalysisResult;
}

export async function setCachedAnalysis(
  cacheKey: string,
  analysis: AnalysisResult
): Promise<void> {
  const database = await getDB();
  await database.put('analyses', {
    ...(analysis as any),
    cacheKey,
    cachedAt: Date.now(),
  });
}

export async function clearAnalysisCache(prKey?: string): Promise<void> {
  const database = await getDB();
  if (prKey) {
    const keys = await database.getAllKeys('analyses');
    for (const key of keys) {
      if ((key as string).startsWith(prKey)) {
        await database.delete('analyses', key);
      }
    }
  } else {
    await database.clear('analyses');
  }
}

// ─── File Explanation Cache ───────────────────────────────────────────────────

export async function getCachedExplanation(
  prKey: string,
  filename: string
): Promise<FileExplanation | null> {
  const database = await getDB();
  const key = `${prKey}::${filename}`;
  const record = await database.get('explanations', key);
  if (!record) return null;

  // Explanations cache for 7 days
  const ageMs = Date.now() - record.cachedAt;
  if (ageMs > 7 * 24 * 60 * 60 * 1000) {
    await database.delete('explanations', key);
    return null;
  }

  const { cachedAt, ...explanation } = record;
  return explanation as unknown as FileExplanation;
}

export async function setCachedExplanation(
  prKey: string,
  explanation: FileExplanation
): Promise<void> {
  const database = await getDB();
  const key = `${prKey}::${explanation.filename}`;
  await database.put('explanations', {
    ...(explanation as any),
    cacheKey: key,
    cachedAt: Date.now(),
  });
}

// ─── Review Progress ──────────────────────────────────────────────────────────

export async function getReviewProgress(prKey: string): Promise<PRReviewProgress | null> {
  const database = await getDB();
  return database.get('progress', prKey) ?? null;
}

export async function setReviewProgress(progress: PRReviewProgress): Promise<void> {
  const database = await getDB();
  await database.put('progress', { ...progress, lastVisited: Date.now() });
}

export async function markFileReviewed(
  prKey: string,
  filename: string,
  reviewed: boolean
): Promise<void> {
  const database = await getDB();
  const existing = await database.get('progress', prKey);
  const progress: PRReviewProgress = existing ?? {
    key: prKey,
    files: {},
    lastVisited: Date.now(),
  };

  progress.files[filename] = {
    filename,
    reviewed,
    reviewedAt: reviewed ? Date.now() : undefined,
  };
  progress.lastVisited = Date.now();

  await database.put('progress', progress);
}
