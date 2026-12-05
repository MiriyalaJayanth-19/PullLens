import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, ExternalLink, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import type { PRFile, FileExplanation } from '@/types';
import { Button, Skeleton, FormattedText } from '@/components/ui';
import { useSettingsStore } from '@/store/settings';
import { explainFile } from '@/services/ai/router';
import { collectPRContext } from '@/services/github/api';
import { getCachedExplanation, setCachedExplanation } from '@/services/cache/idb-cache';
import { parsePRUrl } from '@/utils/github-url';

interface FileExplainerProps {
  file: PRFile;
  prKey: string;
}

export function FileExplainer({ file, prKey }: FileExplainerProps) {
  const { settings } = useSettingsStore();
  const [explanation, setExplanation] = useState<FileExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [showReview, setShowReview] = useState(true);
  const [showQuestions, setShowQuestions] = useState(false);

  const loadExplanation = async (force = false) => {
    setLoading(true);
    setError(null);

    try {
      if (!force) {
        const cached = await getCachedExplanation(prKey, file.filename);
        if (cached) {
          setExplanation(cached);
          setLoaded(true);
          setLoading(false);
          return;
        }
      }

      const prInfo = parsePRUrl(`https://github.com/${prKey}`);
      if (!prInfo) throw new Error('Invalid PR key');

      const context = await collectPRContext(prInfo.owner, prInfo.repo, prInfo.number, {
        pat: settings.llm.githubPat,
        maxDiffLines: 150,
      });

      const expl = await explainFile(file, context, settings.llm);
      await setCachedExplanation(prKey, expl);
      setExplanation(expl);
      setLoaded(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (!loaded && !loading) {
      loadExplanation();
    }
  }, [file.filename]); // eslint-disable-line

  return (
    <div className="space-y-2.5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Brain size={14} className="text-[#4f46e5] shrink-0" />
        <span className="text-[13px] font-bold text-[var(--pl-text)]">
          AI File Explanation
        </span>
        <div className="flex-1" />
        {loaded && (
          <button
            onClick={() => loadExplanation(true)}
            className="text-[11px] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RefreshCw size={10} />
            Refresh
          </button>
        )}
        <a
          href={file.blobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-semibold text-[var(--pl-accent)] hover:underline flex items-center gap-1 transition-colors ml-2"
        >
          <ExternalLink size={11} />
          View Diff
        </a>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3.5 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] flex flex-col items-center gap-2 py-4 px-3">
          <span className="text-xs text-[#dc2626] text-center">{error}</span>
          <Button size="sm" variant="secondary" onClick={() => loadExplanation(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* Content Card */}
      {explanation && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-4 space-y-3.5 shadow-xs"
        >
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--pl-text-muted)]">
              What Changed
            </div>
            <p className="text-xs text-[var(--pl-text)] leading-relaxed">
              <FormattedText text={explanation.whatChanged} />
            </p>
          </div>

          <div className="h-px bg-[var(--pl-border)]" />

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--pl-text-muted)]">
              Why It Changed
            </div>
            <p className="text-xs text-[var(--pl-text)] leading-relaxed">
              <FormattedText text={explanation.whyItLikelyChanged} />
            </p>
          </div>

          <div className="h-px bg-[var(--pl-border)]" />

          {/* What to Review & Edge Cases */}
          <div>
            <button
              onClick={() => setShowReview(!showReview)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4f46e5]">
                What to Review &amp; Edge Cases
              </span>
              {showReview ? (
                <ChevronUp size={13} className="text-[#4f46e5]" />
              ) : (
                <ChevronDown size={13} className="text-[#4f46e5]" />
              )}
            </button>
            {showReview && (
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--pl-text)] leading-relaxed">
                {explanation.whatToReview && (
                  <li className="flex items-start gap-2">
                    <span className="text-[var(--pl-text-muted)] mt-0.5">&bull;</span>
                    <FormattedText text={explanation.whatToReview} />
                  </li>
                )}
                {explanation.edgeCases && (
                  <li className="flex items-start gap-2">
                    <span className="text-[var(--pl-text-muted)] mt-0.5">&bull;</span>
                    <FormattedText text={explanation.edgeCases} />
                  </li>
                )}
              </ul>
            )}
          </div>

          {explanation.reviewQuestions.length > 0 && (
            <>
              <div className="h-px bg-[var(--pl-border)]" />
              <div>
                <button
                  onClick={() => setShowQuestions(!showQuestions)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#b45309]">
                    Questions to Ask Author ({explanation.reviewQuestions.length})
                  </span>
                  {showQuestions ? (
                    <ChevronUp size={13} className="text-[#b45309]" />
                  ) : (
                    <ChevronDown size={13} className="text-[#b45309]" />
                  )}
                </button>
                {showQuestions && (
                  <ul className="mt-2 space-y-1.5 text-xs text-[var(--pl-text)] leading-relaxed">
                    {explanation.reviewQuestions.map((q, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#b45309] mt-0.5">&bull;</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}
