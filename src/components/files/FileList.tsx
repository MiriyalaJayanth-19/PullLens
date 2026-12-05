import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, SlidersHorizontal, X, ChevronDown, ChevronUp,
  CheckCircle2, Circle, FileCode2, Server, Database,
  Layers, Settings2, TestTube2, BookOpen, Shield,
  Package, HelpCircle, Eye, AlertTriangle
} from 'lucide-react';
import type { AnalysisResult, PRFile, FileCategory, RiskLevel } from '@/types';
import { Badge, RiskBadge } from '@/components/ui';
import { FileExplainer } from './FileExplainer';
import { useProgressStore } from '@/store/progress';
import { useAnalysisStore } from '@/store/analysis';
import { cn } from '@/components/ui/utils';

interface FileListProps {
  result: AnalysisResult;
  prKey: string;
}

const CATEGORY_ICONS: Record<FileCategory, React.ReactNode> = {
  frontend: <FileCode2 size={14} className="text-[#4f46e5]" />,
  backend: <Server size={14} className="text-[#0d5c5a]" />,
  database: <Database size={14} className="text-[#e11d48]" />,
  infrastructure: <Layers size={14} className="text-[#ea580c]" />,
  configuration: <Settings2 size={14} className="text-[#ca8a04]" />,
  tests: <TestTube2 size={14} className="text-[#059669]" />,
  documentation: <BookOpen size={14} className="text-[#64748b]" />,
  security: <Shield size={14} className="text-[#dc2626]" />,
  dependencies: <Package size={14} className="text-[#b45309]" />,
  unknown: <HelpCircle size={14} className="text-[#64748b]" />,
};

const CATEGORY_LABELS: Record<FileCategory, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  infrastructure: 'Infrastructure',
  configuration: 'Config',
  tests: 'Tests',
  documentation: 'Docs',
  security: 'Security',
  dependencies: 'Dependencies',
  unknown: 'Other',
};

const RISK_ORDER: Record<RiskLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function FileList({ result, prKey }: FileListProps) {
  const { ui, setSearch, setFilterCategory, setFilterRisk } = useAnalysisStore();
  const { reviewedFiles, toggleFileReviewed } = useProgressStore();
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const languages = useMemo(() => {
    const exts = new Set(result.files.map(f => f.extension).filter(Boolean));
    return Array.from(exts).sort();
  }, [result.files]);

  const categories = useMemo(() => {
    const cats = new Set(result.files.map(f => f.category));
    return Array.from(cats).sort();
  }, [result.files]);

  const filteredFiles = useMemo(() => {
    let files = result.files;

    if (ui.searchQuery) {
      const q = ui.searchQuery.toLowerCase();
      files = files.filter(f =>
        f.filename.toLowerCase().includes(q) ||
        f.directory.toLowerCase().includes(q)
      );
    }
    if (ui.filterCategory) files = files.filter(f => f.category === ui.filterCategory);
    if (ui.filterRisk) files = files.filter(f => f.riskLevel === ui.filterRisk);
    if (ui.filterLanguage) files = files.filter(f => f.extension === ui.filterLanguage);
    if (ui.filterReviewed !== undefined) {
      files = files.filter(f => (reviewedFiles[f.filename] ?? false) === ui.filterReviewed);
    }

    return files;
  }, [result.files, ui, reviewedFiles]);

  const grouped = useMemo(() => {
    const groups: Record<string, PRFile[]> = {};
    for (const file of filteredFiles) {
      const key = file.category;
      if (!groups[key]) groups[key] = [];
      groups[key].push(file);
    }
    return Object.entries(groups).sort(([, a], [, b]) => {
      const aRisk = Math.min(...a.map(f => RISK_ORDER[f.riskLevel]));
      const bRisk = Math.min(...b.map(f => RISK_ORDER[f.riskLevel]));
      return aRisk - bRisk;
    });
  }, [filteredFiles]);

  const hasFilters = !!(ui.filterCategory || ui.filterRisk || ui.filterLanguage || ui.filterReviewed !== undefined);

  return (
    <div className="flex flex-col h-full bg-[var(--pl-bg)]">
      {/* Search & Filter Bar */}
      <div className="sticky top-0 z-10 bg-[var(--pl-bg)] px-3.5 pt-3 pb-2 space-y-2">
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="flex-1 flex items-center gap-2 bg-[var(--pl-surface)] border border-[var(--pl-border)] rounded-xl px-3 py-2 focus-within:border-[var(--pl-accent)] transition-colors shadow-xs">
            <Search size={13} className="text-[var(--pl-text-muted)] shrink-0" />
            <input
              type="text"
              placeholder="Search files..."
              value={ui.searchQuery}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-xs text-[var(--pl-text)] placeholder:text-[var(--pl-text-subtle)] outline-none min-w-0"
            />
            {ui.searchQuery && (
              <button onClick={() => setSearch('')} className="cursor-pointer">
                <X size={12} className="text-[var(--pl-text-muted)] hover:text-[var(--pl-text)]" />
              </button>
            )}
          </div>

          {/* Filters Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shadow-xs cursor-pointer shrink-0',
              hasFilters
                ? 'bg-[var(--pl-accent-soft)] border-[var(--pl-accent)] text-[var(--pl-accent-soft-text)]'
                : 'bg-[var(--pl-surface)] border-[var(--pl-border)] text-[var(--pl-text)] hover:bg-[var(--pl-surface-2)]'
            )}
          >
            <SlidersHorizontal size={12} />
            Filters
            {hasFilters && (
              <span className="w-4 h-4 rounded-full bg-[var(--pl-accent)] text-white text-[9px] flex items-center justify-center">
                !
              </span>
            )}
          </button>
        </div>

        {/* Filter dropdowns */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <select
                  value={ui.filterCategory ?? ''}
                  onChange={e => setFilterCategory((e.target.value as FileCategory) || undefined)}
                  className="text-xs bg-[var(--pl-surface)] border border-[var(--pl-border)] rounded-lg px-2 py-1 text-[var(--pl-text)] outline-none focus:border-[var(--pl-accent)]"
                >
                  <option value="">All Categories</option>
                  {categories.map(c => (
                    <option key={c} value={c}>{CATEGORY_LABELS[c as FileCategory]}</option>
                  ))}
                </select>

                <select
                  value={ui.filterRisk ?? ''}
                  onChange={e => setFilterRisk((e.target.value as RiskLevel) || undefined)}
                  className="text-xs bg-[var(--pl-surface)] border border-[var(--pl-border)] rounded-lg px-2 py-1 text-[var(--pl-text)] outline-none focus:border-[var(--pl-accent)]"
                >
                  <option value="">All Risks</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

                <select
                  value={ui.filterLanguage ?? ''}
                  onChange={e => useAnalysisStore.getState().setFilterLanguage(e.target.value || undefined)}
                  className="text-xs bg-[var(--pl-surface)] border border-[var(--pl-border)] rounded-lg px-2 py-1 text-[var(--pl-text)] outline-none focus:border-[var(--pl-accent)]"
                >
                  <option value="">All Languages</option>
                  {languages.map(l => <option key={l} value={l}>{l || 'no ext'}</option>)}
                </select>

                <button
                  onClick={() => useAnalysisStore.getState().setFilterReviewed(
                    ui.filterReviewed === undefined ? false : ui.filterReviewed === false ? true : undefined
                  )}
                  className={cn(
                    'flex items-center gap-1 px-2 py-1 rounded-lg text-xs border transition-colors font-medium cursor-pointer',
                    ui.filterReviewed === false
                      ? 'bg-[#fef3c7] border-[#fde68a] text-[#92400e]'
                      : ui.filterReviewed === true
                      ? 'bg-[#d1fae5] border-[#a7f3d0] text-[#065f46]'
                      : 'bg-[var(--pl-surface)] border-[var(--pl-border)] text-[var(--pl-text-muted)]'
                  )}
                >
                  <Eye size={11} />
                  {ui.filterReviewed === false ? 'Unreviewed' : ui.filterReviewed === true ? 'Reviewed' : 'Status'}
                </button>

                {hasFilters && (
                  <button
                    onClick={() => {
                      setFilterCategory(undefined);
                      setFilterRisk(undefined);
                      useAnalysisStore.getState().setFilterLanguage(undefined);
                      useAnalysisStore.getState().setFilterReviewed(undefined);
                    }}
                    className="text-[11px] font-semibold text-[#dc2626] hover:underline ml-auto cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* File Groups & Selected File Explanation */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-6 space-y-2.5">
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center px-4">
            <Search size={20} className="text-[var(--pl-text-subtle)] mb-2" />
            <span className="text-xs text-[var(--pl-text-muted)]">No files match your filters</span>
          </div>
        ) : (
          <>
            {grouped.map(([category, files], groupIdx) => (
              <FileGroup
                key={category}
                category={category as FileCategory}
                files={files}
                groupIdx={groupIdx}
                expandedFile={expandedFile}
                onToggleExpand={(filename) =>
                  setExpandedFile(expandedFile === filename ? null : filename)
                }
                onToggleReviewed={(filename) => toggleFileReviewed(prKey, filename)}
                reviewedFiles={reviewedFiles}
              />
            ))}

            {expandedFile && (() => {
              const selected = result.files.find(f => f.filename === expandedFile);
              return selected ? (
                <div className="pt-1">
                  <FileExplainer file={selected} prKey={prKey} />
                </div>
              ) : null;
            })()}
          </>
        )}
      </div>
    </div>
  );
}

// ─── File Group ───────────────────────────────────────────────────────────────

interface FileGroupProps {
  category: FileCategory;
  files: PRFile[];
  groupIdx: number;
  expandedFile: string | null;
  onToggleExpand: (filename: string) => void;
  onToggleReviewed: (filename: string) => void;
  reviewedFiles: Record<string, boolean>;
}

function FileGroup({ category, files, groupIdx, expandedFile, onToggleExpand, onToggleReviewed, reviewedFiles }: FileGroupProps) {
  const [collapsed, setCollapsed] = useState(false);
  const containsExpanded = files.some(f => f.filename === expandedFile);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: groupIdx * 0.04 }}
      className={cn(
        'rounded-xl bg-[var(--pl-surface)] border overflow-hidden shadow-xs transition-colors',
        containsExpanded ? 'border-[var(--pl-accent)]' : 'border-[var(--pl-border)]'
      )}
    >
      {/* Group Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center gap-2 px-3.5 py-2.5 bg-[var(--pl-surface)] hover:bg-[var(--pl-surface-2)]/60 transition-colors border-b border-[var(--pl-border)] cursor-pointer"
      >
        {CATEGORY_ICONS[category]}
        <span className="text-[13px] font-bold text-[var(--pl-text)] flex-1 text-left">
          {CATEGORY_LABELS[category]}
        </span>
        <span className="text-[11px] font-mono text-[var(--pl-text-muted)]">
          {files.length} {files.length === 1 ? 'file' : 'files'}
        </span>
      </button>

      {/* Files */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            {files.map((file, idx) => (
              <div key={file.filename}>
                <FileCard
                  file={file}
                  isReviewed={reviewedFiles[file.filename] ?? false}
                  isExpanded={expandedFile === file.filename}
                  onToggleExpand={() => onToggleExpand(file.filename)}
                  onToggleReviewed={() => onToggleReviewed(file.filename)}
                  isLast={idx === files.length - 1}
                />
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── File Card ────────────────────────────────────────────────────────────────

interface FileCardProps {
  file: PRFile;
  isReviewed: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleReviewed: () => void;
  isLast: boolean;
}

const RISK_INDICATOR: Record<RiskLevel, string> = {
  low: 'bg-[#10b981]',
  medium: 'bg-[#b45309]',
  high: 'bg-[#dc2626]',
  critical: 'bg-[#991b1b]',
};

const COMPACT_RISK_BADGE: Record<RiskLevel, string> = {
  low: 'bg-[#d1fae5] text-[#065f46]',
  medium: 'bg-[#fef3c7] text-[#92400e]',
  high: 'bg-[#fee2e2] text-[#991b1b]',
  critical: 'bg-[#991b1b] text-white',
};

function FileCard({ file, isReviewed, isExpanded, onToggleExpand, onToggleReviewed, isLast }: FileCardProps) {
  const basename = file.filename.split('/').pop() ?? file.filename;
  const rawDir = file.filename.includes('/') ? file.filename.slice(0, file.filename.lastIndexOf('/')) : '';
  const dir = rawDir.length > 26 ? `...${rawDir.slice(-24)}` : rawDir;

  return (
    <div
      className={cn(
        'transition-colors',
        !isLast && 'border-b border-[var(--pl-border)]',
        isReviewed ? 'bg-[var(--pl-surface-2)]/50' : 'bg-[var(--pl-surface)]',
        isExpanded && 'bg-[var(--pl-accent-soft)]/30'
      )}
    >
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        {/* Review checkbox */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleReviewed(); }}
          className="shrink-0 transition-colors cursor-pointer"
          title={isReviewed ? 'Mark as unreviewed' : 'Mark as reviewed'}
        >
          {isReviewed ? (
            <CheckCircle2 size={15} className="text-[var(--pl-accent)]" />
          ) : (
            <Circle size={15} className="text-[var(--pl-border)] hover:text-[var(--pl-text-muted)]" />
          )}
        </button>

        {/* Risk dot */}
        <div className={cn('w-2 h-2 rounded-full shrink-0', RISK_INDICATOR[file.riskLevel])} />

        {/* File info */}
        <button
          onClick={onToggleExpand}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className={cn(
                'text-xs font-mono font-semibold truncate',
                isReviewed ? 'text-[var(--pl-text-muted)] line-through' : 'text-[var(--pl-text)]'
              )}>
                {basename}
              </div>
              {dir && (
                <div className="text-[10px] font-mono text-[var(--pl-text-muted)] truncate">
                  {dir}/
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {file.riskLevel !== 'low' && (
                <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize', COMPACT_RISK_BADGE[file.riskLevel])}>
                  {file.riskLevel}
                </span>
              )}
              <span className="text-[11px] font-mono text-[var(--pl-text-muted)]">
                +{file.additions} / -{file.deletions}
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Risk reasons */}
      {file.riskReasons.length > 0 && !isExpanded && (
        <div className="px-3.5 pb-2.5 pl-10 space-y-1">
          {file.riskReasons.slice(0, 2).map((r, i) => (
            <div key={i} className="text-[10px] font-medium text-[#b45309] flex items-start gap-1.5">
              <AlertTriangle size={10} className="mt-[1px] shrink-0" />
              <span className="leading-tight">{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
