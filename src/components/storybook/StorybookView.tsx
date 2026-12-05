import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  Eye,
  GitBranch,
  Sparkles,
  Crosshair,
} from 'lucide-react';
import type { AnalysisResult, PRFile, StoryRole, StorybookStep } from '@/types';
import { Button, RiskBadge, FormattedText } from '@/components/ui';
import { cn } from '@/components/ui/utils';
import { useAnalysisStore } from '@/store/analysis';
import { useProgressStore } from '@/store/progress';
import { buildFallbackStorybook, ROLE_LABELS } from '@/services/analysis/storybook';
import { isOnPRFilesTab, openPRFilesTab, scrollToPRFile } from '@/utils/github-dom';

interface StorybookViewProps {
  result: AnalysisResult;
  prKey: string;
}

const COMPACT_ROLE_LABELS: Record<StoryRole, string> = {
  schema: 'Schema',
  security: 'Security',
  config: 'Config',
  contract: 'Contract',
  core: 'Core Logic',
  integration: 'Wiring',
  ui: 'UI',
  test: 'Tests',
  docs: 'Docs',
};

export function StorybookView({ result, prKey }: StorybookViewProps) {
  const { ui, setActiveStoryStep } = useAnalysisStore();
  const { reviewedFiles, toggleFileReviewed } = useProgressStore();
  const [autoJump, setAutoJump] = useState(true);
  const [jumpNotice, setJumpNotice] = useState<string | null>(null);

  const storybook = useMemo(
    () => result.storybook ?? buildFallbackStorybook(result.files),
    [result]
  );

  const fileMap = useMemo(() => {
    const map = new Map<string, PRFile>();
    for (const f of result.files) {
      map.set(f.filename, f);
    }
    return map;
  }, [result.files]);

  const stepIndexByFile = useMemo(() => {
    const map = new Map<string, number>();
    storybook.steps.forEach((s, idx) => map.set(s.filename, idx));
    return map;
  }, [storybook.steps]);

  const totalSteps = storybook.steps.length;
  const safeIndex = totalSteps > 0 ? Math.min(ui.activeStoryStep, totalSteps - 1) : 0;
  const activeStep: StorybookStep | undefined = storybook.steps[safeIndex];
  const activeFile = activeStep ? fileMap.get(activeStep.filename) : undefined;
  const onFilesTab = isOnPRFilesTab();

  const triggerJump = (filename: string) => {
    const res = scrollToPRFile(filename);
    if (!res.onFilesTab) {
      setJumpNotice('Switch to GitHub "Files changed" tab to auto-scroll to diffs.');
    } else if (!res.found) {
      setJumpNotice('File diff not yet rendered in DOM (try scrolling GitHub or expanding large diffs).');
    } else {
      setJumpNotice(null);
    }
  };

  const selectStep = (index: number, shouldJump = autoJump) => {
    if (index < 0 || index >= totalSteps) return;
    setActiveStoryStep(index);
    if (shouldJump) {
      const target = storybook.steps[index];
      if (target) triggerJump(target.filename);
    }
  };

  const handleMarkAndNext = async () => {
    if (!activeStep) return;
    const isReviewed = reviewedFiles[activeStep.filename] ?? false;
    if (!isReviewed) {
      await toggleFileReviewed(prKey, activeStep.filename);
    }

    const nextUnreviewed = storybook.steps.findIndex(
      (s, idx) => idx > safeIndex && !(reviewedFiles[s.filename] ?? false)
    );
    if (nextUnreviewed !== -1) {
      selectStep(nextUnreviewed);
    } else if (safeIndex + 1 < totalSteps) {
      selectStep(safeIndex + 1);
    }
  };

  if (totalSteps === 0 || !activeStep) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-[var(--pl-text-muted)]">
        <Compass size={28} className="mb-2 text-[var(--pl-accent)] opacity-70" />
        <p className="text-xs font-medium">No files available for a guided walkthrough.</p>
      </div>
    );
  }

  const isCurrentReviewed = reviewedFiles[activeStep.filename] ?? false;
  const reviewedInStory = storybook.steps.filter(s => reviewedFiles[s.filename]).length;

  return (
    <div className="p-3.5 space-y-3 bg-[var(--pl-bg)]">
      {/* Reading Order Narrative Header */}
      <div className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3.5 space-y-2 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <GitBranch size={13} className="text-[var(--pl-accent)]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--pl-text)]">
              Reading Order
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoJump(!autoJump)}
              title="Automatically scroll GitHub diff when stepping through the story"
              className={cn(
                'text-[10px] font-semibold px-2.5 py-0.5 rounded-full border transition-colors flex items-center gap-1 cursor-pointer',
                autoJump
                  ? 'bg-[var(--pl-accent-soft)] text-[var(--pl-accent-soft-text)] border-[var(--pl-accent-soft-border)]'
                  : 'bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] border-[var(--pl-border)]'
              )}
            >
              <Crosshair size={10} />
              Auto-jump
            </button>
            <span className="text-[11px] font-mono font-semibold text-[var(--pl-text-muted)]">
              {reviewedInStory} / {totalSteps}
            </span>
          </div>
        </div>

        <p className="text-xs text-[var(--pl-text)] leading-relaxed">
          {storybook.narrativeArc}
        </p>

        {!onFilesTab && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--pl-border)]">
            <span className="text-[10px] text-[var(--pl-text-muted)]">
              Open the Files tab to jump directly to diffs.
            </span>
            <button
              onClick={openPRFilesTab}
              className="text-[10px] font-bold text-[var(--pl-accent)] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              Open Files tab
              <ExternalLink size={10} />
            </button>
          </div>
        )}
      </div>

      {/* Active Step Spotlight */}
      <motion.div
        key={activeStep.filename}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className="rounded-xl bg-[var(--pl-surface)] border-2 border-[var(--pl-accent)] p-3.5 space-y-3 shadow-sm"
      >
        {/* Step Meta Row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--pl-accent)] text-white text-[10px] font-bold">
              Step {safeIndex + 1} / {totalSteps}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--pl-surface-2)] border border-[var(--pl-border)] text-[var(--pl-text-muted)] text-[10px] font-semibold">
              {ROLE_LABELS[activeStep.role]}
            </span>
          </div>
          {activeFile && <RiskBadge level={activeFile.riskLevel} />}
        </div>

        {/* Chapter Title & File Path */}
        <div>
          <h3 className="text-[15px] font-bold text-[var(--pl-text)] leading-snug">
            {activeStep.chapterTitle}
          </h3>
          <div className="flex items-center justify-between gap-2 mt-1">
            <code className="text-[11px] font-mono text-[var(--pl-text-muted)] truncate" title={activeStep.filename}>
              {activeStep.filename}
            </code>
            <div className="flex items-center gap-2 shrink-0">
              {activeFile && (
                <span className="text-[11px] font-mono font-semibold">
                  <span className="text-[#059669]">+{activeFile.additions}</span>
                  <span className="text-[#dc2626] ml-1">-{activeFile.deletions}</span>
                </span>
              )}
              <button
                onClick={() => triggerJump(activeStep.filename)}
                className="text-[11px] font-semibold text-[var(--pl-accent)] hover:opacity-80 flex items-center gap-1 cursor-pointer"
                title="Scroll GitHub diff to this file"
              >
                <Eye size={11} />
                Jump
              </button>
            </div>
          </div>
        </div>

        {jumpNotice && (
          <div className="text-[10px] text-[#92400e] bg-[#fef3c7] border border-[#fde68a] rounded-lg px-2.5 py-1.5">
            {jumpNotice}
          </div>
        )}

        {/* Narrative */}
        <p className="text-xs text-[var(--pl-text)] leading-relaxed">
          <FormattedText text={activeStep.narrative} />
        </p>

        {/* Focus Hint */}
        <div className="rounded-xl bg-[var(--pl-bg)] border border-[var(--pl-border)] p-2.5 flex items-start gap-2">
          <Sparkles size={13} className="text-[#6366f1] shrink-0 mt-0.5" />
          <div className="text-[11px] text-[var(--pl-text)] leading-snug">
            <span className="font-bold text-[#6366f1]">What to verify: </span>
            <FormattedText text={activeStep.focusHint} />
          </div>
        </div>

        {/* Dependency Connections */}
        {(activeStep.dependsOn.length > 0 || activeStep.usedBy.length > 0) && (
          <div className="space-y-1.5 pt-1 border-t border-[var(--pl-border)]">
            {activeStep.dependsOn.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-semibold text-[var(--pl-text-muted)] flex items-center gap-1 mr-1">
                  <GitBranch size={10} />
                  Reads from:
                </span>
                {activeStep.dependsOn.map(dep => {
                  const targetIdx = stepIndexByFile.get(dep);
                  return (
                    <button
                      key={dep}
                      onClick={() => targetIdx !== undefined && selectStep(targetIdx)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--pl-surface-2)] hover:border-[var(--pl-accent)] text-[var(--pl-text)] border border-[var(--pl-border)] transition-colors cursor-pointer"
                      title={dep}
                    >
                      {dep.split('/').pop()}
                    </button>
                  );
                })}
              </div>
            )}
            {activeStep.usedBy.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-semibold text-[var(--pl-text-muted)] flex items-center gap-1 mr-1">
                  <ArrowRight size={10} />
                  Used by:
                </span>
                {activeStep.usedBy.map(consumer => {
                  const targetIdx = stepIndexByFile.get(consumer);
                  return (
                    <button
                      key={consumer}
                      onClick={() => targetIdx !== undefined && selectStep(targetIdx)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--pl-accent-soft)] text-[var(--pl-accent-soft-text)] border border-[var(--pl-accent-soft-border)] transition-colors cursor-pointer"
                      title={consumer}
                    >
                      {consumer.split('/').pop()}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Stepper Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="secondary"
            size="sm"
            icon={<ChevronLeft size={13} />}
            disabled={safeIndex === 0}
            onClick={() => selectStep(safeIndex - 1)}
          >
            Prev
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={<CheckCircle2 size={13} />}
            onClick={handleMarkAndNext}
            className="flex-1 justify-center"
          >
            {isCurrentReviewed
              ? safeIndex + 1 < totalSteps
                ? 'Next Step'
                : 'Done'
              : safeIndex + 1 < totalSteps
              ? 'Mark Read & Next'
              : 'Mark Read'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={safeIndex + 1 >= totalSteps}
            onClick={() => selectStep(safeIndex + 1)}
          >
            Next
            <ChevronRight size={13} />
          </Button>
        </div>
      </motion.div>

      {/* Story Timeline */}
      <div className="space-y-2 pt-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--pl-text-muted)] px-0.5">
          All Chapters ({totalSteps})
        </div>

        <div className="space-y-1.5">
          {storybook.steps.map((step, idx) => {
            const isActive = idx === safeIndex;
            const isRead = reviewedFiles[step.filename] ?? false;
            const file = fileMap.get(step.filename);

            return (
              <button
                key={step.filename}
                onClick={() => selectStep(idx)}
                className={cn(
                  'w-full text-left rounded-xl px-3 py-2.5 border transition-all flex items-center gap-2.5 cursor-pointer',
                  isActive
                    ? 'bg-[var(--pl-surface)] border-[var(--pl-accent)] shadow-xs'
                    : 'bg-[var(--pl-surface)] border-[var(--pl-border)] hover:border-[var(--pl-text-subtle)]'
                )}
              >
                <div className="shrink-0">
                  {isRead ? (
                    <CheckCircle2 size={20} className="text-[var(--pl-accent)]" />
                  ) : (
                    <span
                      className={cn(
                        'w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center',
                        isActive
                          ? 'bg-[var(--pl-accent)] text-white'
                          : 'border border-[var(--pl-border)] text-[var(--pl-text-muted)] bg-[var(--pl-bg)]'
                      )}
                    >
                      {idx + 1}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold truncate leading-snug">
                    <span
                      className={
                        isRead
                          ? 'text-[var(--pl-text-muted)] line-through'
                          : 'text-[var(--pl-text)]'
                      }
                    >
                      {step.chapterTitle}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--pl-text-muted)] truncate mt-0.5">
                    {step.filename}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--pl-surface-2)] border border-[var(--pl-border)] text-[var(--pl-text-muted)]">
                    {COMPACT_ROLE_LABELS[step.role]}
                  </span>
                  {file && (
                    <span className="text-[10px] font-mono text-[var(--pl-text-muted)]">
                      +{file.additions} / -{file.deletions}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
