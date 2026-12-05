import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, Clock, ShieldCheck, TrendingUp,
  Sparkles, GitBranch, Play, AlertCircle
} from 'lucide-react';
import type { AnalysisResult } from '@/types';
import type { GitHubPRInfo } from '@/utils/github-url';
import { formatMinutes } from '@/utils/token-estimator';
import { cn } from '@/components/ui/utils';
import { FormattedText } from '@/components/ui';
import { useAnalysisStore } from '@/store/analysis';
import { useProgressStore } from '@/store/progress';

interface ExecutiveSummaryProps {
  result: AnalysisResult;
  prInfo?: GitHubPRInfo;
}

export function ExecutiveSummary({ result, prInfo }: ExecutiveSummaryProps) {
  const { setActiveTab } = useAnalysisStore();
  const { getReviewedCount } = useProgressStore();

  const reviewedCount = getReviewedCount();
  const totalFiles = result.files.length;
  const progressPct = totalFiles > 0 ? Math.min(100, (reviewedCount / totalFiles) * 100) : 0;

  const riskConfig = {
    low: { text: 'text-[#0d5c5a]', bar: 'bg-[#0d5c5a]', label: 'Low', icon: <ShieldCheck size={14} /> },
    medium: { text: 'text-[#b45309]', bar: 'bg-[#b45309]', label: 'Moderate', icon: <AlertTriangle size={14} /> },
    high: { text: 'text-[#b91c1c]', bar: 'bg-[#b91c1c]', label: 'High', icon: <AlertTriangle size={14} /> },
    critical: { text: 'text-[#991b1b]', bar: 'bg-[#991b1b]', label: 'Critical', icon: <AlertTriangle size={14} /> },
  };
  const currentRisk = riskConfig[result.riskLevel] || riskConfig.low;

  const complexitySubtitle =
    result.complexityScore <= 3
      ? 'Low change spread'
      : result.complexityScore <= 6
      ? 'Moderate change spread'
      : 'High change spread';

  const complexityText =
    result.complexityScore <= 3
      ? 'text-[#0d5c5a]'
      : result.complexityScore <= 6
      ? 'text-[#b45309]'
      : 'text-[#b91c1c]';

  const complexityBar =
    result.complexityScore <= 3
      ? 'bg-[#0d5c5a]'
      : result.complexityScore <= 6
      ? 'bg-[#b45309]'
      : 'bg-[#b91c1c]';

  return (
    <div className="flex flex-col h-full bg-[var(--pl-bg)] text-[var(--pl-text)]">
      {/* PR & Review Progress Strip */}
      <div className="px-3.5 pt-3 pb-2.5 space-y-2 bg-[var(--pl-bg)]">
        <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--pl-text-muted)]">
          <span className="flex items-center gap-1.5 truncate font-medium text-[var(--pl-text)]">
            <GitBranch size={13} className="text-[var(--pl-text-muted)] shrink-0" />
            <span className="truncate">
              PR #{prInfo?.number || result.prNumber} &middot; {prInfo?.repo || 'repo'}
            </span>
          </span>
          <span className="shrink-0 font-semibold">
            {reviewedCount} / {totalFiles} files
          </span>
        </div>
        <div className="relative h-1 w-full bg-[var(--pl-border)] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[var(--pl-accent)] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(progressPct, totalFiles > 0 ? 2 : 0)}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>

      <div className="px-3.5 pb-6 space-y-3 overflow-y-auto">
        {/* Risk & Complexity Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Overall Risk Card */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3.5 flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase">
                Overall Risk
              </span>
              <span className={currentRisk.text}>{currentRisk.icon}</span>
            </div>
            <div>
              <div className={cn('text-lg font-bold tracking-tight leading-tight', currentRisk.text)}>
                {currentRisk.label}
              </div>
              <div className="text-[11px] font-mono text-[var(--pl-text-muted)] mt-0.5">
                Score {result.riskScore} / 100
              </div>
              <div className="h-1.5 w-full bg-[var(--pl-surface-2)] rounded-full mt-2.5 overflow-hidden">
                <div
                  className={cn('h-full rounded-full', currentRisk.bar)}
                  style={{ width: `${result.riskScore}%` }}
                />
              </div>
            </div>
          </motion.div>

          {/* Complexity Card */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3.5 flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase">
                Complexity
              </span>
              <TrendingUp size={14} className={complexityText} />
            </div>
            <div>
              <div className={cn('text-lg font-bold tracking-tight leading-tight', complexityText)}>
                {result.complexityScore} / 10
              </div>
              <div className="text-[11px] text-[var(--pl-text-muted)] mt-0.5 truncate">
                {complexitySubtitle}
              </div>
              <div className="h-1.5 w-full bg-[var(--pl-surface-2)] rounded-full mt-2.5 overflow-hidden">
                <div
                  className={cn('h-full rounded-full', complexityBar)}
                  style={{ width: `${(result.complexityScore / 10) * 100}%` }}
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Review Time & CTA */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3 flex items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[var(--pl-surface-2)] border border-[var(--pl-border)] flex items-center justify-center shrink-0">
              <Clock size={16} className="text-[var(--pl-accent)]" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase">
                Review Time
              </span>
              <span className="text-[15px] font-bold text-[var(--pl-text)] leading-tight">
                ~{formatMinutes(result.estimatedReviewMinutes)}
              </span>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('story')}
            className="flex items-center gap-1.5 bg-[var(--pl-accent)] hover:bg-[var(--pl-accent-hover)] active:scale-[0.98] text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer"
          >
            <Play size={11} className="fill-current" />
            Start Review
          </button>
        </motion.div>

        {/* AI Analysis Summary Heading */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center gap-1.5 px-0.5">
            <Sparkles size={15} className="text-[#4f46e5]" />
            <span className="text-[13px] font-bold text-[var(--pl-text)]">
              AI Analysis Summary
            </span>
          </div>

          {/* Purpose & Business Impact Card */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-4 space-y-3.5 shadow-xs"
          >
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase">
                Purpose
              </div>
              <p className="text-xs leading-relaxed text-[var(--pl-text)]">
                <FormattedText text={result.purpose || result.summary} />
              </p>
            </div>

            {result.businessImpact && (
              <>
                <div className="h-px bg-[var(--pl-border)]" />
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase">
                    Business Impact
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--pl-text)]">
                    <FormattedText text={result.businessImpact} />
                  </p>
                </div>
              </>
            )}
          </motion.div>

          {/* Potential Risks Card */}
          {result.potentialRisks && result.potentialRisks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="rounded-xl bg-[var(--pl-danger-bg)] border border-[var(--pl-danger-border)] p-4 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle size={13} className="text-[#b91c1c]" />
                <span className="text-[10px] font-bold text-[#b91c1c] tracking-wider uppercase">
                  Potential Risks
                </span>
              </div>
              <ul className="space-y-1.5">
                {result.potentialRisks.map((risk, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-[var(--pl-danger-text)] leading-relaxed">
                    <span className="text-[#b91c1c] mt-0.5 shrink-0">&bull;</span>
                    <FormattedText text={risk} />
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
