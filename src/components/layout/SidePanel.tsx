import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, X, RefreshCw,
  Settings, Zap, FileText, AlertTriangle,
  CheckCircle2, Wifi, WifiOff, RotateCcw, Scan, Lock, Compass,
  Moon, Sun, GitPullRequest, BadgeCheck
} from 'lucide-react';
import { useAnalysisStore } from '@/store/analysis';
import { useSettingsStore } from '@/store/settings';
import { useProgressStore } from '@/store/progress';
import { Button, Spinner } from '@/components/ui';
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

export function SidePanel({ prInfo, onClose, isDark: githubIsDark }: SidePanelProps) {
  const { status, result, error, progressMessage, setStatus, setResult, setError, ui, setActiveTab } = useAnalysisStore();
  const { settings, updateSettings } = useSettingsStore();
  const { loadProgress } = useProgressStore();
  const [isCollapsed] = useState(false);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'auto' && githubIsDark);

  const toggleTheme = () => {
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const startAnalysis = useCallback(async (forceRefresh = false) => {
    if (!settings.onboardingComplete) return;

    try {
      if (!forceRefresh) {
        setStatus('collecting', 'Checking cache...');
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

      await setCachedAnalysis(exactCacheKey, analysisResult);
      setResult(analysisResult);
      await loadProgress(prInfo.fullKey);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  }, [prInfo, settings, setStatus, setResult, setError, loadProgress]);

  React.useEffect(() => {
    if (settings.onboardingComplete && settings.autoAnalyze && status === 'idle') {
      startAnalysis();
    }
  }, [prInfo.fullKey]); // eslint-disable-line

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'summary', label: 'Summary', icon: <GitPullRequest size={13} /> },
    { id: 'story', label: 'Story', icon: <Compass size={13} /> },
    {
      id: 'files',
      label: 'Files',
      icon: <FileText size={13} />,
      count: result?.files.length,
    },
    {
      id: 'concerns',
      label: 'Risks',
      icon: <AlertTriangle size={13} />,
      count: result?.concerns.length,
    },
  ];

  const provName = settings.llm.provider.charAt(0).toUpperCase() + settings.llm.provider.slice(1);

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className={cn(
        'flex flex-col h-full',
        'bg-[var(--pl-bg)] border-l border-[var(--pl-border)]',
        'text-[var(--pl-text)] font-sans select-text',
        isDark && 'pl-dark'
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[var(--pl-border)] shrink-0 bg-[var(--pl-surface)]">
        {/* Logo */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[var(--pl-accent)] flex items-center justify-center text-white shrink-0 shadow-xs">
            <Scan size={15} />
          </div>
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-[var(--pl-text)]">
              PullLens
            </span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] border border-[var(--pl-border)]">
              v1
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(status === 'complete' || status === 'cached') && (
            <span
              title={status === 'cached' ? 'Cached analysis' : 'Analysis complete'}
              className="w-7 h-7 rounded-full bg-[var(--pl-accent-soft)] text-[var(--pl-accent)] flex items-center justify-center"
            >
              <BadgeCheck size={14} />
            </span>
          )}
          {status === 'error' && (
            <span
              title="Analysis error"
              className="w-7 h-7 rounded-full bg-[#fee2e2] text-[#dc2626] flex items-center justify-center"
            >
              <WifiOff size={14} />
            </span>
          )}

          <button
            onClick={toggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-7 h-7 rounded-full border border-[var(--pl-border)] bg-[var(--pl-surface)] hover:bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? <Sun size={13} /> : <Moon size={13} />}
          </button>

          {settings.onboardingComplete && (status === 'complete' || status === 'cached' || status === 'error') && (
            <button
              onClick={() => startAnalysis(true)}
              title="Re-analyze PR"
              className="w-7 h-7 rounded-full border border-[var(--pl-border)] bg-[var(--pl-surface)] hover:bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw size={12} />
            </button>
          )}

          <button
            onClick={onClose}
            title="Close PullLens"
            className="w-7 h-7 rounded-full hover:bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="flex flex-col flex-1 min-h-0">
          {!settings.onboardingComplete ? (
            <div className="flex-1 overflow-y-auto min-h-0">
              <OnboardingWizard />
            </div>
          ) : (
            <>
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

              {(status === 'complete' || status === 'cached') && result && (
                <>
                  {/* Segmented Control Navigation */}
                  <div className="px-3 py-2.5 bg-[var(--pl-surface)] shrink-0 border-b border-[var(--pl-border)]">
                    <div className="flex p-1 bg-[var(--pl-surface-2)] rounded-xl border border-[var(--pl-border)]">
                      {tabs.map(tab => {
                        const isActive = ui.activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                              'flex-1 flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer',
                              isActive
                                ? 'bg-[var(--pl-surface)] text-[var(--pl-text)] shadow-sm'
                                : 'text-[var(--pl-text-muted)] hover:text-[var(--pl-text)]'
                            )}
                          >
                            {tab.icon}
                            <span>{tab.label}</span>
                            {tab.count !== undefined && tab.count > 0 && (
                              <span
                                className={cn(
                                  'px-1.5 py-0.5 text-[10px] font-bold rounded-md leading-none flex items-center justify-center',
                                  tab.id === 'concerns'
                                    ? 'bg-[#fee2e2] text-[#b91c1c]'
                                    : isActive
                                    ? 'bg-[var(--pl-accent)] text-white'
                                    : 'bg-[var(--pl-surface)] text-[var(--pl-text-muted)] border border-[var(--pl-border)]'
                                )}
                              >
                                {tab.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tab Content */}
                  <div className="flex-1 overflow-y-auto bg-[var(--pl-bg)]">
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
        </div>
      )}

      {/* Footer */}
      {!isCollapsed && (
        <div className="px-3.5 py-2 border-t border-[var(--pl-border)] flex items-center justify-between shrink-0 bg-[var(--pl-surface)]">
          <span className="text-[11px] font-medium text-[var(--pl-accent)] flex items-center gap-1.5">
            <Lock size={11} />
            100% private · {provName}
          </span>
          <button
            onClick={() => {
              useSettingsStore.getState().updateSettings({ onboardingComplete: false });
            }}
            className="text-[11px] font-medium text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Settings size={11} />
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
      <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-4 bg-[var(--pl-bg)]">
        <div className="w-14 h-14 rounded-2xl bg-[var(--pl-surface)] border border-[var(--pl-border)] flex items-center justify-center shadow-sm">
          <Brain size={28} className="text-[var(--pl-accent)]" />
        </div>
        <div>
          <div className="text-sm font-bold text-[var(--pl-text)] mb-1">
            Ready to analyze
          </div>
          <div className="text-xs text-[var(--pl-text-muted)]">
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
    <div className="flex flex-col items-center justify-center flex-1 p-6 gap-5 bg-[var(--pl-bg)]">
      <div className="w-12 h-12 rounded-2xl bg-[var(--pl-surface)] border border-[var(--pl-border)] flex items-center justify-center shadow-sm">
        <Brain size={24} className="text-[var(--pl-accent)] animate-pulse" />
      </div>

      <div className="w-full max-w-[260px] space-y-2.5">
        {stages.map(stage => {
          const isActive = status === stage.key;
          const isDone = status === 'analyzing' && stage.key === 'collecting';
          return (
            <div key={stage.key} className="flex items-center gap-2.5">
              <div
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors',
                  isDone
                    ? 'bg-[var(--pl-accent-soft)] border-[var(--pl-accent-soft-border)] text-[var(--pl-accent)]'
                    : isActive
                    ? 'bg-[var(--pl-accent)] border-[var(--pl-accent)] text-white'
                    : 'bg-[var(--pl-surface)] border-[var(--pl-border)] text-[var(--pl-text-muted)]'
                )}
              >
                {isDone ? <CheckCircle2 size={13} /> : isActive ? <Spinner size="sm" /> : stage.icon}
              </div>
              <span
                className={cn(
                  'text-xs font-semibold',
                  isActive ? 'text-[var(--pl-text)]' : 'text-[var(--pl-text-muted)]'
                )}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {message && (
        <p className="text-[11px] font-mono text-[var(--pl-text-muted)] text-center">
          {message}
        </p>
      )}
    </div>
  );
}

// ─── Error State ──────────────────────────────────────────────────────────────

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-4 w-full bg-[var(--pl-bg)]">
      <div className="w-12 h-12 rounded-2xl bg-[var(--pl-danger-bg)] border border-[var(--pl-danger-border)] flex items-center justify-center shrink-0">
        <AlertTriangle size={24} className="text-[#dc2626]" />
      </div>
      <div className="flex flex-col items-center w-full max-w-full min-h-0">
        <div className="text-sm font-bold text-[var(--pl-text)] mb-3">
          Analysis failed
        </div>
        <div className="w-full text-left bg-[var(--pl-surface)] border border-[var(--pl-danger-border)] rounded-xl p-3 max-h-[200px] overflow-y-auto">
          <p className="text-xs text-[#dc2626] break-words font-mono whitespace-pre-wrap leading-relaxed">
            {error}
          </p>
        </div>
      </div>
      <Button variant="secondary" onClick={onRetry} icon={<RotateCcw size={12} />} className="mt-1 shrink-0">
        Retry
      </Button>
    </div>
  );
}
