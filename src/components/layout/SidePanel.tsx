import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, X, RefreshCw, ChevronLeft, ChevronRight,
  Settings, Zap, Shield, Clock, FileCode2, AlertTriangle,
  CheckCircle2, Wifi, WifiOff, RotateCcw, Scan, Lock, Compass
} from 'lucide-react';
import { useAnalysisStore } from '@/store/analysis';
import { useSettingsStore } from '@/store/settings';
import { useProgressStore } from '@/store/progress';
import { Button, Spinner, Badge } from '@/components/ui';
import { ExecutiveSummary } from '@/components/dashboard/ExecutiveSummary';
import { StorybookView } from '@/components/storybook/StorybookView';
import { FileList } from '@/components/files/FileList';
import { ConcernList } from '@/components/concerns/ConcernList';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { collectPRContext } from '@/services/github/api';
import { analyzePR } from '@/services/ai/router';
import { getCachedAnalysis, setCachedAnalysis } from '@/services/cache/idb-cache';
import type { GitHubPRInfo } from '@/utils/github-url';
import { cn } from '@/components/ui/utils';

interface SidePanelProps {
  prInfo: GitHubPRInfo;
  onClose: () => void;
  isDark: boolean;
}

type Tab = 'summary' | 'story' | 'files' | 'concerns';

export function SidePanel({ prInfo, onClose }: SidePanelProps) {
  const { status, result, error, progressMessage, setStatus, setResult, setError, ui, setActiveTab } = useAnalysisStore();
  const { settings } = useSettingsStore();
  const { loadProgress, getReviewedCount } = useProgressStore();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const startAnalysis = useCallback(async (forceRefresh = false) => {
    if (!settings.onboardingComplete) return;

    try {
      const cacheKey = `${prInfo.fullKey}@${Date.now()}`;

      // Check cache first
      if (!forceRefresh) {
        setStatus('collecting', 'Checking cache...');
        // We'll get headSha after fetching metadata
      }

      setStatus('collecting', 'Collecting PR data from GitHub...');
      const context = await collectPRContext(
        prInfo.owner,
        prInfo.repo,
        prInfo.number,
        {
          pat: settings.llm.githubPat,
          maxDiffLines: settings.llm.includeDiffs ? settings.llm.maxDiffLines : 0,
        }
      );

      // Check cache with actual headSha
      const exactCacheKey = `${prInfo.fullKey}@${context.metadata.headSha}`;
      if (!forceRefresh) {
        const cached = await getCachedAnalysis(exactCacheKey, settings.llm.cacheDurationHours);
        if (cached) {
          setResult(cached, true);
          await loadProgress(prInfo.fullKey);
          return;
        }
      }

      setStatus('analyzing', 'Analyzing with AI...');
      const analysisResult = await analyzePR(context, settings.llm, (msg) => {
        setStatus('analyzing', msg);
      });

      // Cache the result
      await setCachedAnalysis(exactCacheKey, analysisResult);

      setResult(analysisResult);
      await loadProgress(prInfo.fullKey);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  }, [prInfo, settings, setStatus, setResult, setError, loadProgress]);

  // Auto-analyze on mount if onboarding is complete
  React.useEffect(() => {
    if (settings.onboardingComplete && settings.autoAnalyze && status === 'idle') {
      startAnalysis();
    }
  }, [prInfo.fullKey]); // eslint-disable-line

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'summary', label: 'Summary', icon: <Brain size={14} /> },
    { id: 'story', label: 'Story', icon: <Compass size={14} /> },
    {
      id: 'files',
      label: 'Files',
      icon: <FileCode2 size={14} />,
      count: result?.files.length,
    },
    {
      id: 'concerns',
      label: 'Concerns',
      icon: <AlertTriangle size={14} />,
      count: result?.concerns.length,
    },
  ];

  const reviewedCount = getReviewedCount();
  const totalFiles = result?.files.length ?? 0;
  const provName = settings.llm.provider.charAt(0).toUpperCase() + settings.llm.provider.slice(1);

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className={cn(
        'flex flex-col h-full',
        'bg-[#0b1326]',
        'border-l border-[#31394d]',
        'text-[#f8fafc]',
        'font-sans select-text'
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#31394d] shrink-0 bg-[#0b1326]">
        {/* Logo */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Scan size={18} className="text-[#6366f1] shrink-0" />
          {!isCollapsed && (
            <div className="min-w-0 flex items-center gap-1.5">
              <div className="text-[15px] font-bold tracking-tight text-[#f8fafc]">
                PullLens
              </div>
              <div className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#131b2e] text-[#94a3b8] border border-[#31394d]">
                v1
              </div>
            </div>
          )}
        </div>

        {/* Status indicator */}
        {!isCollapsed && (
          <div className="flex items-center gap-1.5 shrink-0">
            {status === 'cached' && (
              <Badge variant="muted" size="sm">Cached</Badge>
            )}
            {status === 'complete' && (
              <CheckCircle2 size={14} className="text-[#10b981]" />
            )}
            {status === 'error' && (
              <WifiOff size={14} className="text-[#ef4444]" />
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {status === 'complete' || status === 'cached' || status === 'error' ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={12} />}
              onClick={() => startAnalysis(true)}
              title="Re-analyze"
              className="w-7 h-7 p-0 justify-center text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#131b2e]"
            />
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            icon={isCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? 'Expand' : 'Collapse'}
            className="w-7 h-7 p-0 justify-center text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#131b2e]"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<X size={14} />}
            onClick={onClose}
            title="Close PullLens"
            className="w-7 h-7 p-0 justify-center text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#131b2e]"
          />
        </div>
      </div>

      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Onboarding */}
            {!settings.onboardingComplete ? (
              <div className="flex-1 overflow-y-auto">
                <OnboardingWizard />
              </div>
            ) : (
              <>
                {/* Loading / Error / Idle State */}
                {(status === 'idle' || status === 'collecting' || status === 'analyzing') && (
                  <LoadingState
                    status={status}
                    message={progressMessage}
                    onStart={() => startAnalysis()}
                  />
                )}

                {status === 'error' && (
                  <ErrorState error={error ?? 'Unknown error'} onRetry={() => startAnalysis(true)} />
                )}

                {/* Results */}
                {(status === 'complete' || status === 'cached') && result && (
                  <>
                    {/* Segmented Control Navigation */}
                    <div className="p-3 bg-[#0b1326] shrink-0 border-b border-[#31394d]">
                      <div className="flex p-1 bg-[#131b2e] rounded-lg border border-[#31394d]">
                        {tabs.map(tab => {
                          const isActive = ui.activeTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              onClick={() => setActiveTab(tab.id)}
                              className={cn(
                                'flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md transition-all relative',
                                isActive 
                                  ? 'bg-[#31394d] text-[#f8fafc] shadow-sm' 
                                  : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#31394d]/50'
                              )}
                            >
                              {tab.icon}
                              {tab.label}
                              {tab.count !== undefined && tab.count > 0 && (
                                <span className={cn(
                                  "px-1.5 py-0.5 text-[10px] font-bold rounded-sm leading-none flex items-center justify-center",
                                  tab.id === 'concerns' && isActive ? "bg-[#ef4444] text-white" 
                                  : tab.id === 'concerns' ? "bg-[#ef4444]/20 text-[#ef4444]" 
                                  : isActive ? "bg-[#6366f1] text-white"
                                  : "bg-[#0b1326] text-[#94a3b8]"
                                )}>
                                  {tab.count}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Review Progress Bar */}
                    {totalFiles > 0 && (
                      <div className="px-3 py-2 border-b border-[#31394d] bg-[#0b1326] shrink-0">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-semibold text-[#94a3b8] tracking-wider uppercase">
                            Review Progress
                          </span>
                          <span className="text-[10px] font-semibold text-[#94a3b8]">
                            {reviewedCount}/{totalFiles} files
                          </span>
                        </div>
                        <div className="h-1 bg-[#131b2e] rounded-full overflow-hidden border border-[#31394d]/50">
                          <motion.div
                            className="h-full bg-[#10b981] rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${totalFiles > 0 ? (reviewedCount / totalFiles) * 100 : 0}%` }}
                            transition={{ duration: 0.4 }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Tab Content */}
                    <div className="flex-1 overflow-y-auto bg-[#0b1326]">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={ui.activeTab}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="h-full"
                        >
                          {ui.activeTab === 'summary' && <ExecutiveSummary result={result} prInfo={prInfo} />}
                          {ui.activeTab === 'story' && (
                            <StorybookView result={result} prKey={prInfo.fullKey} />
                          )}
                          {ui.activeTab === 'files' && (
                            <FileList result={result} prKey={prInfo.fullKey} />
                          )}
                          {ui.activeTab === 'concerns' && <ConcernList concerns={result.concerns} />}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      {!isCollapsed && (
        <div className="px-3 py-2 border-t border-[#31394d] flex items-center justify-between shrink-0 bg-[#0b1326]">
          <span className="text-[10px] font-medium text-[#10b981] flex items-center gap-1">
            <Lock size={10} />
            100% private · {provName}
          </span>
          <button
            onClick={() => {
              useSettingsStore.getState().updateSettings({ onboardingComplete: false });
            }}
            className="text-[10px] font-medium text-[#94a3b8] hover:text-[#6366f1] flex items-center gap-1 transition-colors"
          >
            <Settings size={10} />
            Settings
          </button>
        </div>
      )}
    </motion.div>
  );
}

// ─── Loading State ────────────────────────────────────────────────────────────

function LoadingState({
  status,
  message,
  onStart,
}: {
  status: string;
  message: string;
  onStart: () => void;
}) {
  if (status === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-4 bg-[#0b1326]">
        <div className="w-14 h-14 rounded bg-[#131b2e] border border-[#31394d] flex items-center justify-center shadow-lg">
          <Brain size={28} className="text-[#6366f1]" />
        </div>
        <div>
          <div className="text-sm font-semibold text-[#f8fafc] mb-1">
            Ready to analyze
          </div>
          <div className="text-xs text-[#94a3b8]">
            AI-powered review intelligence for this PR
          </div>
        </div>
        <Button variant="primary" onClick={onStart} icon={<Zap size={14} />}>
          Analyze PR
        </Button>
      </div>
    );
  }

  const stages = [
    { key: 'collecting', label: 'Collecting PR data', icon: <Wifi size={14} /> },
    { key: 'analyzing', label: 'AI analysis', icon: <Brain size={14} /> },
  ];

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-6 gap-5 bg-[#0b1326]">
      <div className="w-12 h-12 rounded bg-[#131b2e] border border-[#31394d] flex items-center justify-center shadow-lg animate-pulse-soft">
        <Brain size={24} className="text-[#6366f1]" />
      </div>

      <div className="w-full space-y-2">
        {stages.map(stage => {
          const isActive = status === stage.key;
          const isDone = status === 'analyzing' && stage.key === 'collecting';
          return (
            <div key={stage.key} className="flex items-center gap-2.5">
              <div className={cn(
                'w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors',
                isDone ? 'bg-[#064e3b]/30 border-[#059669]/30 text-[#10b981]' :
                isActive ? 'bg-[#6366f1]/20 border-[#6366f1] text-[#6366f1]' :
                'bg-[#131b2e] border-[#31394d] text-[#94a3b8]'
              )}>
                {isDone ? <CheckCircle2 size={12} /> : isActive ? <Spinner size="sm" /> : stage.icon}
              </div>
              <span className={cn(
                'text-xs font-semibold',
                isActive ? 'text-[#f8fafc]' : 'text-[#94a3b8]'
              )}>
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {message && (
        <p className="text-2xs font-mono text-[#94a3b8] text-center animate-pulse-soft">
          {message}
        </p>
      )}
    </div>
  );
}

// ─── Error State ──────────────────────────────────────────────────────────────

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-4 w-full bg-[#0b1326]">
      <div className="w-12 h-12 rounded bg-[#7f1d1d]/20 border border-[#ef4444]/30 flex items-center justify-center shrink-0 shadow-sm">
        <AlertTriangle size={24} className="text-[#ef4444]" />
      </div>
      <div className="flex flex-col items-center w-full max-w-full min-h-0">
        <div className="text-sm font-semibold text-[#f8fafc] mb-3">
          Analysis failed
        </div>
        <div className="w-full text-left bg-[#131b2e] border border-[#ef4444]/30 rounded p-3 max-h-[200px] overflow-y-auto shadow-inner">
          <p className="text-xs text-[#ef4444] break-words font-mono whitespace-pre-wrap leading-relaxed">
            {error}
          </p>
        </div>
      </div>
      <Button variant="secondary" onClick={onRetry} icon={<RotateCcw size={12} />} className="mt-2 shrink-0 shadow-sm">
        Try Again
      </Button>
    </div>
  );
}
