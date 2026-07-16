import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Filter, X, ChevronDown, ChevronUp,
  CheckCircle2, Circle, FileCode2, Database, Server,
  Layers, Settings2, TestTube2, BookOpen, Shield,
  Package, HelpCircle, Eye, AlertTriangle
} from 'lucide-react';
import type { AnalysisResult, PRFile, FileCategory, RiskLevel } from '@/types';
import { Badge, RiskBadge, Button } from '@/components/ui';
import { FileExplainer } from './FileExplainer';
import { useProgressStore } from '@/store/progress';
import { useAnalysisStore } from '@/store/analysis';
import { cn } from '@/components/ui/utils';

interface FileListProps {
  result: AnalysisResult;
  prKey: string;
}

const CATEGORY_ICONS: Record<FileCategory, React.ReactNode> = {
  frontend: <FileCode2 size={12} className="text-[#818dfb]" />,
  backend: <Server size={12} className="text-[#a78bfa]" />,
  database: <Database size={12} className="text-[#fb7185]" />,
  infrastructure: <Layers size={12} className="text-[#fb923c]" />,
  configuration: <Settings2 size={12} className="text-[#facc15]" />,
  tests: <TestTube2 size={12} className="text-[#34d399]" />,
  documentation: <BookOpen size={12} className="text-[#94a3b8]" />,
  security: <Shield size={12} className="text-[#fb7185]" />,
  dependencies: <Package size={12} className="text-[#a78bfa]" />,
  unknown: <HelpCircle size={12} className="text-[#94a3b8]" />,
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

  // Get unique languages
  const languages = useMemo(() => {
    const exts = new Set(result.files.map(f => f.extension).filter(Boolean));
    return Array.from(exts).sort();
  }, [result.files]);

  // Get unique categories present
  const categories = useMemo(() => {
    const cats = new Set(result.files.map(f => f.category));
    return Array.from(cats).sort();
  }, [result.files]);

  // Filter and group files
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

  // Group by category
  const grouped = useMemo(() => {
    const groups: Record<string, PRFile[]> = {};
    for (const file of filteredFiles) {
      const key = file.category;
      if (!groups[key]) groups[key] = [];
      groups[key].push(file);
    }
    // Sort groups by highest risk file within
    return Object.entries(groups).sort(([, a], [, b]) => {
      const aRisk = Math.min(...a.map(f => RISK_ORDER[f.riskLevel]));
      const bRisk = Math.min(...b.map(f => RISK_ORDER[f.riskLevel]));
      return aRisk - bRisk;
    });
  }, [filteredFiles]);

  const hasFilters = !!(ui.filterCategory || ui.filterRisk || ui.filterLanguage || ui.filterReviewed !== undefined);

  return (
    <div className="flex flex-col h-full bg-[#0b1326]">
      {/* Search & Filter Bar */}
      <div className="sticky top-0 z-10 bg-[#0b1326] border-b border-[#31394d] px-3 py-2 space-y-2">
        {/* Search */}
        <div className="flex items-center gap-1.5 bg-[#131b2e] border border-[#31394d] rounded px-2.5 py-1.5 focus-within:border-[#6366f1] transition-colors">
          <Search size={12} className="text-[#94a3b8] shrink-0" />
          <input
            type="text"
            placeholder="Search files..."
            value={ui.searchQuery}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-xs text-[#f8fafc] placeholder:text-[#475569] outline-none"
          />
          {ui.searchQuery && (
            <button onClick={() => setSearch('')}>
              <X size={12} className="text-[#94a3b8] hover:text-[#f8fafc]" />
            </button>
          )}
        </div>

        {/* Filter row */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors font-medium',
              hasFilters
                ? 'bg-[#6366f1]/20 text-[#818dfb]'
                : 'bg-[#131b2e] text-[#94a3b8] hover:bg-[#31394d] hover:text-[#f8fafc]'
            )}
          >
            <Filter size={11} />
            Filters
            {hasFilters && <span className="ml-0.5 w-4 h-4 rounded-full bg-[#6366f1] text-white text-[9px] flex items-center justify-center">!</span>}
          </button>

          {hasFilters && (
            <button
              onClick={() => { setFilterCategory(undefined); setFilterRisk(undefined); }}
              className="text-2xs font-semibold text-[#ef4444] hover:underline"
            >
              Clear
            </button>
          )}

          <div className="flex-1" />

          <span className="text-2xs font-mono text-[#94a3b8]">
            {filteredFiles.length} / {result.files.length}
          </span>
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
              <div className="flex flex-wrap gap-1.5 pt-1">
                {/* Category filter */}
                <select
                  value={ui.filterCategory ?? ''}
                  onChange={e => setFilterCategory((e.target.value as FileCategory) || undefined)}
                  className="text-xs bg-[#131b2e] border border-[#31394d] rounded px-2 py-1 text-[#f8fafc] outline-none focus:border-[#6366f1]"
                >
                  <option value="">All Categories</option>
                  {categories.map(c => (
                    <option key={c} value={c}>{CATEGORY_LABELS[c as FileCategory]}</option>
                  ))}
                </select>

                {/* Risk filter */}
                <select
                  value={ui.filterRisk ?? ''}
                  onChange={e => setFilterRisk((e.target.value as RiskLevel) || undefined)}
                  className="text-xs bg-[#131b2e] border border-[#31394d] rounded px-2 py-1 text-[#f8fafc] outline-none focus:border-[#6366f1]"
                >
                  <option value="">All Risks</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

                {/* Language filter */}
                <select
                  value={ui.filterLanguage ?? ''}
                  onChange={e => useAnalysisStore.getState().setFilterLanguage(e.target.value || undefined)}
                  className="text-xs bg-[#131b2e] border border-[#31394d] rounded px-2 py-1 text-[#f8fafc] outline-none focus:border-[#6366f1]"
                >
                  <option value="">All Languages</option>
                  {languages.map(l => <option key={l} value={l}>{l || 'no ext'}</option>)}
                </select>

                {/* Reviewed filter */}
                <button
                  onClick={() => useAnalysisStore.getState().setFilterReviewed(
                    ui.filterReviewed === undefined ? false : ui.filterReviewed === false ? true : undefined
                  )}
                  className={cn(
                    'flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors font-medium',
                    ui.filterReviewed === false
                      ? 'bg-[#eab308]/20 border-[#eab308]/30 text-[#facc15]'
                      : ui.filterReviewed === true
                      ? 'bg-[#10b981]/20 border-[#10b981]/30 text-[#34d399]'
                      : 'bg-[#131b2e] border-[#31394d] text-[#94a3b8]'
                  )}
                >
                  <Eye size={11} />
                  {ui.filterReviewed === false ? 'Unreviewed' : ui.filterReviewed === true ? 'Reviewed' : 'Status'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* File Groups */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center px-4">
            <Search size={20} className="text-[#475569] mb-2" />
            <span className="text-xs text-[#94a3b8]">No files match your filters</span>
          </div>
        ) : (
          grouped.map(([category, files], groupIdx) => (
            <FileGroup
              key={category}
              category={category as FileCategory}
              files={files}
              groupIdx={groupIdx}
              expandedFile={expandedFile}
              onToggleExpand={(filename) =>
                setExpandedFile(expandedFile === filename ? null : filename)
              }
              onToggleReviewed={toggleFileReviewed}
              reviewedFiles={reviewedFiles}
              prKey={prKey}
            />
          ))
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
  prKey: string;
}

function FileGroup({ category, files, groupIdx, expandedFile, onToggleExpand, onToggleReviewed, reviewedFiles, prKey }: FileGroupProps) {
  const [collapsed, setCollapsed] = useState(false);
  const highRiskCount = files.filter(f => f.riskLevel === 'high' || f.riskLevel === 'critical').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: groupIdx * 0.04 }}
      className="rounded bg-[#131b2e] border border-[#31394d] overflow-hidden"
    >
      {/* Group Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-[#131b2e] hover:bg-[#31394d]/50 transition-colors border-b border-[#31394d]/50"
      >
        {CATEGORY_ICONS[category]}
        <span className="text-xs font-semibold text-[#f8fafc] flex-1 text-left tracking-wide">
          {CATEGORY_LABELS[category]}
        </span>
        <span className="text-[10px] font-mono text-[#94a3b8] bg-[#0b1326] px-1.5 py-0.5 rounded border border-[#31394d]">{files.length}</span>
        {highRiskCount > 0 && (
          <Badge variant="danger" size="sm">{highRiskCount} risk</Badge>
        )}
        <div className="text-[#94a3b8]">
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </div>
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
                <AnimatePresence>
                  {expandedFile === file.filename && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                    >
                      <FileExplainer file={file} prKey={prKey} />
                    </motion.div>
                  )}
                </AnimatePresence>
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

const STATUS_COLORS = {
  added: 'text-[#10b981]',
  removed: 'text-[#ef4444]',
  modified: 'text-[#6366f1]',
  renamed: 'text-[#f59e0b]',
  default: 'text-[#94a3b8]',
};

const RISK_INDICATOR: Record<RiskLevel, string> = {
  low: 'bg-[#10b981]',
  medium: 'bg-[#f59e0b]',
  high: 'bg-[#ef4444]',
  critical: 'bg-[#7f1d1d]',
};

function FileCard({ file, isReviewed, isExpanded, onToggleExpand, onToggleReviewed, isLast }: FileCardProps) {
  const basename = file.filename.split('/').pop() ?? file.filename;
  const dir = file.filename.includes('/') ? file.filename.slice(0, file.filename.lastIndexOf('/')) : '';

  return (
    <div
      className={cn(
        'transition-colors',
        !isLast && 'border-b border-[#31394d]/50',
        isReviewed ? 'bg-[#0b1326]/50' : 'bg-[#131b2e]',
        isExpanded && 'bg-[#6366f1]/5'
      )}
    >
      <div className="flex items-start gap-2 px-3 py-2.5">
        {/* Review checkbox */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleReviewed(); }}
          className="mt-0.5 shrink-0 transition-colors"
          title={isReviewed ? 'Mark as unreviewed' : 'Mark as reviewed'}
        >
          {isReviewed ? (
            <CheckCircle2 size={14} className="text-[#10b981]" />
          ) : (
            <Circle size={14} className="text-[#31394d] hover:text-[#94a3b8]" />
          )}
        </button>

        {/* Risk dot */}
        <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 shadow-sm', RISK_INDICATOR[file.riskLevel])} />

        {/* File info */}
        <button
          onClick={onToggleExpand}
          className="flex-1 min-w-0 text-left"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={cn(
              'text-xs font-semibold truncate tracking-tight',
              isReviewed
                ? 'text-[#475569] line-through'
                : 'text-[#f8fafc]'
            )}>
              {basename}
            </span>
            {file.status !== 'modified' && (
              <span className={cn(
                'text-[9px] font-bold tracking-widest uppercase shrink-0',
                STATUS_COLORS[file.status as keyof typeof STATUS_COLORS] ?? STATUS_COLORS.default
              )}>
                {file.status === 'added' ? 'ADD' : file.status === 'removed' ? 'DEL' : file.status}
              </span>
            )}
          </div>
          {dir && (
            <div className="text-[10px] text-[#64748b] truncate mt-0.5 font-mono">
              {dir}/
            </div>
          )}

          {/* Stats & Risk */}
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[10px] font-mono font-medium text-[#10b981]">+{file.additions}</span>
            <span className="text-[10px] font-mono font-medium text-[#ef4444]">-{file.deletions}</span>
            {file.riskLevel !== 'low' && <RiskBadge level={file.riskLevel} />}
          </div>
        </button>

        {/* Expand indicator */}
        <button onClick={onToggleExpand} className="shrink-0 mt-1 text-[#475569] hover:text-[#94a3b8]">
          {isExpanded ? (
            <ChevronUp size={14} />
          ) : (
            <ChevronDown size={14} />
          )}
        </button>
      </div>

      {/* Risk reasons */}
      {file.riskReasons.length > 0 && !isExpanded && (
        <div className="px-3 pb-3 pl-[calc(14px+8px+8px)] space-y-1">
          {file.riskReasons.slice(0, 2).map((r, i) => (
            <div key={i} className="text-[10px] font-medium text-[#f59e0b] flex items-start gap-1.5">
              <AlertTriangle size={10} className="mt-[1px] shrink-0" />
              <span className="leading-tight">{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
