import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, ExternalLink, RefreshCw, ChevronRight, HelpCircle } from 'lucide-react';
import type { PRFile, FileExplanation } from '@/types';
import { Button, Spinner, Skeleton } from '@/components/ui';
import { useSettingsStore } from '@/store/settings';
import { useAnalysisStore } from '@/store/analysis';
import { explainFile } from '@/services/ai/router';
import { collectPRContext } from '@/services/github/api';
import { getCachedExplanation, setCachedExplanation } from '@/services/cache/idb-cache';
import { parsePRUrl } from '@/utils/github-url';
import { cn } from '@/components/ui/utils';

interface FileExplainerProps {
  file: PRFile;
  prKey: string;
}

export function FileExplainer({ file, prKey }: FileExplainerProps) {
  const { settings } = useSettingsStore();
  const { result } = useAnalysisStore();
  const [explanation, setExplanation] = useState<FileExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const loadExplanation = async (force = false) => {
    setLoading(true);
    setError(null);

    try {
      // Check cache
      if (!force) {
        const cached = await getCachedExplanation(prKey, file.filename);
        if (cached) {
          setExplanation(cached);
          setLoaded(true);
          setLoading(false);
          return;
        }
      }

      // Parse PR info from key
      const prInfo = parsePRUrl(`https://github.com/${prKey}`);
      if (!prInfo) throw new Error('Invalid PR key');

      // We need the PR context for the explainer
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

  // Auto-load on mount
  React.useEffect(() => {
    if (!loaded && !loading) {
      loadExplanation();
    }
  }, [file.filename]); // eslint-disable-line

  return (
    <div className="bg-[#0b1326] border-t border-[#31394d]/50 px-3 py-3">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Brain size={13} className="text-[#6366f1] shrink-0" />
        <span className="text-xs font-semibold text-[#f8fafc] tracking-wide">
          AI File Explanation
        </span>
        <div className="flex-1" />
        {loaded && (
          <button
            onClick={() => loadExplanation(true)}
            className="text-[10px] text-[#64748b] hover:text-[#f8fafc] flex items-center gap-1 transition-colors"
          >
            <RefreshCw size={10} />
            Refresh
          </button>
        )}
        <a
          href={file.blobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-[#64748b] hover:text-[#f8fafc] flex items-center gap-1 transition-colors ml-2"
        >
          <ExternalLink size={10} />
          View
        </a>
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="flex flex-col items-center gap-2 py-3">
          <span className="text-xs text-[#ef4444]">{error}</span>
          <Button size="sm" variant="secondary" onClick={() => loadExplanation(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* Content */}
      {explanation && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-3"
        >
          <ExplanationSection title="What Changed" content={explanation.whatChanged} />
          <ExplanationSection title="Why It Changed" content={explanation.whyItLikelyChanged} />
          <ExplanationSection title="What to Review" content={explanation.whatToReview} highlight />
          {explanation.edgeCases && (
            <ExplanationSection title="Edge Cases" content={explanation.edgeCases} />
          )}
          {explanation.reviewQuestions.length > 0 && (
            <div className="rounded bg-[#f59e0b]/5 border border-[#f59e0b]/20 p-2.5">
              <div className="flex items-center gap-1.5 mb-2">
                <HelpCircle size={12} className="text-[#f59e0b]" />
                <span className="text-[10px] font-bold text-[#f59e0b] uppercase tracking-wider">
                  Questions to Ask
                </span>
              </div>
              <ul className="space-y-1.5">
                {explanation.reviewQuestions.map((q, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-[#f8fafc] font-medium leading-relaxed">
                    <ChevronRight size={11} className="text-[#f59e0b] mt-0.5 shrink-0" />
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

function ExplanationSection({
  title,
  content,
  highlight = false,
}: {
  title: string;
  content: string;
  highlight?: boolean;
}) {
  return (
    <div className={cn(
      'rounded p-2.5',
      highlight
        ? 'bg-[#6366f1]/10 border border-[#6366f1]/30'
        : 'bg-[#131b2e] border border-[#31394d]'
    )}>
      <div className={cn(
        'text-[10px] font-bold uppercase tracking-wider mb-1.5',
        highlight ? 'text-[#818dfb]' : 'text-[#94a3b8]'
      )}>
        {title}
      </div>
      <p className="text-xs text-[#f8fafc] leading-relaxed font-medium">{content}</p>
    </div>
  );
}
