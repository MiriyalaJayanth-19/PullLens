import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  ArrowRight,
  Eye,
  GitBranch,
  Sparkles,
  Crosshair,
} from 'lucide-react';
import type { AnalysisResult, PRFile, StoryRole, StorybookStep } from '@/types';
import { Badge, Button, RiskBadge } from '@/components/ui';
import { cn } from '@/components/ui/utils';
import { useAnalysisStore } from '@/store/analysis';
import { useProgressStore } from '@/store/progress';
import { buildFallbackStorybook, ROLE_LABELS } from '@/services/analysis/storybook';
import { isOnPRFilesTab, openPRFilesTab, scrollToPRFile } from '@/utils/github-dom';

interface StorybookViewProps {
  result: AnalysisResult;
  prKey: string;
}

const ROLE_BADGE_COLORS: Record<StoryRole, string> = {
  schema: 'bg-[#fb7185]/15 text-[#fb7185] border-[#fb7185]/30',
  security: 'bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/30',
  config: 'bg-[#facc15]/15 text-[#fde047] border-[#facc15]/30',
  contract: 'bg-[#a78bfa]/15 text-[#c4b5fd] border-[#a78bfa]/30',
  core: 'bg-[#6366f1]/15 text-[#a5b4fc] border-[#6366f1]/30',
  integration: 'bg-[#38bdf8]/15 text-[#7dd3fc] border-[#38bdf8]/30',
  ui: 'bg-[#818dfb]/15 text-[#a5b4fc] border-[#818dfb]/30',
  test: 'bg-[#10b981]/15 text-[#34d399] border-[#10b981]/30',
  docs: 'bg-[#94a3b8]/15 text-[#cbd5e1] border-[#94a3b8]/30',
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

    // Advance to next unreviewed step, or simply next step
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
      <div className="flex flex-col items-center justify-center p-8 text-center text-[#94a3b8]">
        <Compass size={28} className="mb-2 text-[#6366f1]/60" />
        <p className="text-xs font-medium">No files available for a guided walkthrough.</p>
      </div>
    );
  }

  const isCurrentReviewed = reviewedFiles[activeStep.filename] ?? false;
  const reviewedInStory = storybook.steps.filter(s => reviewedFiles[s.filename]).length;

  return (
    <div className="p-3 space-y-3 bg-[#0b1326]">
      {/* Narrative Arc Header */}
      <div className="rounded-lg bg-[#131b2e] border border-[#31394d] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Compass size={14} className="text-[#6366f1]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#f8fafc]">
              Guided Reading Order
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoJump(!autoJump)}
              title="Automatically scroll GitHub diff when stepping through the story"
              className={cn(
                'text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors flex items-center gap-1',
                autoJump
                  ? 'bg-[#6366f1]/15 text-[#a5b4fc] border-[#6366f1]/40'
                  : 'bg-[#0b1326] text-[#94a3b8] border-[#31394d]'
              )}
            >
              <Crosshair size={10} />
              Auto-jump
            </button>
            <Badge variant="muted" size="sm">
              {reviewedInStory}/{totalSteps} read
            </Badge>
          </div>
        </div>

        <p className="text-xs text-[#cbd5e1] leading-relaxed">
          {storybook.narrativeArc}
        </p>

        {!onFilesTab && (
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#31394d]/60">
            <span className="text-[10px] text-[#94a3b8]">
              Open the Files tab to jump directly to diffs.
            </span>
            <button
              onClick={openPRFilesTab}
              className="text-[10px] font-bold text-[#818dfb] hover:text-[#a5b4fc] flex items-center gap-1 shrink-0"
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
        className="rounded-lg bg-[#131b2e] border border-[#6366f1]/50 p-3 space-y-2.5 shadow-sm"
      >
        {/* Step Meta Row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-[#6366f1] text-white text-[10px] font-bold">
              Step {safeIndex + 1}/{totalSteps}
            </span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded border text-[10px] font-semibold',
                ROLE_BADGE_COLORS[activeStep.role]
              )}
            >
              {ROLE_LABELS[activeStep.role]}
            </span>
          </div>
          {activeFile && <RiskBadge level={activeFile.riskLevel} />}
        </div>

        {/* Chapter Title & File Path */}
        <div>
          <h3 className="text-sm font-bold text-[#f8fafc] leading-snug">
            {activeStep.chapterTitle}
          </h3>
          <div className="flex items-center justify-between gap-2 mt-1">
            <code className="text-[11px] font-mono text-[#94a3b8] truncate" title={activeStep.filename}>
              {activeStep.filename}
            </code>
            <div className="flex items-center gap-2 shrink-0">
              {activeFile && (
                <span className="text-[10px] font-mono">
                  <span className="text-[#10b981]">+{activeFile.additions}</span>
                  <span className="text-[#475569] mx-0.5">/</span>
                  <span className="text-[#ef4444]">-{activeFile.deletions}</span>
                </span>
              )}
              <button
                onClick={() => triggerJump(activeStep.filename)}
                className="text-[10px] font-bold text-[#818dfb] hover:text-[#f8fafc] flex items-center gap-1 bg-[#0b1326] px-1.5 py-0.5 rounded border border-[#31394d]"
                title="Scroll GitHub diff to this file"
              >
                <Eye size={10} />
                Jump
              </button>
            </div>
          </div>
        </div>

        {jumpNotice && (
          <div className="text-[10px] text-[#fcd34d] bg-[#f59e0b]/10 border border-[#f59e0b]/30 rounded px-2 py-1">
            {jumpNotice}
          </div>
        )}

        {/* Narrative */}
        <p className="text-xs text-[#e2e8f0] leading-relaxed">
          {activeStep.narrative}
        </p>

        {/* Focus Hint */}
        <div className="rounded bg-[#0b1326] border border-[#31394d] p-2 flex items-start gap-2">
          <Sparkles size={12} className="text-[#6366f1] shrink-0 mt-0.5" />
          <div className="text-[11px] text-[#cbd5e1] leading-snug">
            <span className="font-bold text-[#f8fafc]">What to verify: </span>
            {activeStep.focusHint}
          </div>
        </div>

        {/* Dependency Connections */}
        {(activeStep.dependsOn.length > 0 || activeStep.usedBy.length > 0) && (
          <div className="space-y-1.5 pt-1 border-t border-[#31394d]/60">
            {activeStep.dependsOn.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-semibold text-[#94a3b8] flex items-center gap-1 mr-1">
                  <GitBranch size={10} />
                  Reads from:
                </span>
                {activeStep.dependsOn.map(dep => {
                  const targetIdx = stepIndexByFile.get(dep);
                  return (
                    <button
                      key={dep}
                      onClick={() => targetIdx !== undefined && selectStep(targetIdx)}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0b1326] hover:bg-[#31394d] text-[#a5b4fc] border border-[#31394d] transition-colors"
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
                <span className="text-[10px] font-semibold text-[#94a3b8] flex items-center gap-1 mr-1">
                  <ArrowRight size={10} />
                  Used by:
                </span>
                {activeStep.usedBy.map(consumer => {
                  const targetIdx = stepIndexByFile.get(consumer);
                  return (
                    <button
                      key={consumer}
                      onClick={() => targetIdx !== undefined && selectStep(targetIdx)}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0b1326] hover:bg-[#31394d] text-[#34d399] border border-[#31394d] transition-colors"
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
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#31394d]">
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
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] px-1">
          All Chapters ({totalSteps})
        </div>

        <div className="space-y-1">
          {storybook.steps.map((step, idx) => {
            const isActive = idx === safeIndex;
            const isRead = reviewedFiles[step.filename] ?? false;
            const file = fileMap.get(step.filename);

            return (
              <button
                key={step.filename}
                onClick={() => selectStep(idx)}
                className={cn(
                  'w-full text-left rounded-md px-2.5 py-2 border transition-all flex items-start gap-2.5',
                  isActive
                    ? 'bg-[#131b2e] border-[#6366f1] shadow-sm'
                    : 'bg-[#0b1326] border-[#31394d]/70 hover:bg-[#131b2e]/70 hover:border-[#31394d]'
                )}
              >
                <div className="mt-0.5 shrink-0">
                  {isRead ? (
                    <CheckCircle2 size={14} className="text-[#10b981]" />
                  ) : (
                    <Circle
                      size={14}
                      className={isActive ? 'text-[#6366f1]' : 'text-[#475569]'}
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'text-xs font-semibold truncate',
                        isRead ? 'text-[#94a3b8] line-through decoration-[#475569]' : 'text-[#f8fafc]'
                      )}
                    >
                      {idx + 1}. {step.chapterTitle}
                    </span>
                    <span
                      className={cn(
                        'text-[9px] font-semibold px-1.5 py-0.2 rounded border shrink-0',
                        ROLE_BADGE_COLORS[step.role]
                      )}
                    >
                      {ROLE_LABELS[step.role]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[10px] font-mono text-[#64748b] truncate">
                      {step.filename}
                    </span>
                    {file && (
                      <span className="text-[10px] font-mono text-[#64748b] shrink-0">
                        +{file.additions}/-{file.deletions}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

