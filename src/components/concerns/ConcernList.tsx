import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Shield, Zap, TestTube2, ChevronDown, ChevronUp,
  Bug, Lock, Database, RefreshCw, Package, Settings2, XCircle, Brain,
  Info
} from 'lucide-react';
import type { ReviewConcern, RiskLevel } from '@/types';
import { Badge, RiskBadge, ProgressBar } from '@/components/ui';
import { cn } from '@/components/ui/utils';

interface ConcernListProps {
  concerns: ReviewConcern[];
}

const CONCERN_ICONS: Record<ReviewConcern['type'], React.ReactNode> = {
  'missing-validation': <Shield size={13} />,
  'error-handling': <Bug size={13} />,
  'null-safety': <AlertTriangle size={13} />,
  'race-condition': <RefreshCw size={13} />,
  'performance': <Zap size={13} />,
  'missing-tests': <TestTube2 size={13} />,
  'breaking-change': <XCircle size={13} />,
  'dependency-upgrade': <Package size={13} />,
  'config-change': <Settings2 size={13} />,
  'sql-change': <Database size={13} />,
  'security': <Lock size={13} />,
  'general': <Info size={13} />,
};

const CONCERN_COLORS: Record<ReviewConcern['type'], string> = {
  'security': 'text-[#ef4444]',
  'breaking-change': 'text-[#ef4444]',
  'missing-validation': 'text-[#f97316]',
  'error-handling': 'text-[#f97316]',
  'null-safety': 'text-[#f59e0b]',
  'race-condition': 'text-[#f59e0b]',
  'performance': 'text-[#f59e0b]',
  'sql-change': 'text-[#8b5cf6]',
  'dependency-upgrade': 'text-[#8b5cf6]',
  'config-change': 'text-[#94a3b8]',
  'missing-tests': 'text-[#10b981]',
  'general': 'text-[#94a3b8]',
};

export function ConcernList({ concerns }: ConcernListProps) {
  const [filterSeverity, setFilterSeverity] = useState<RiskLevel | 'all'>('all');

  const filtered = filterSeverity === 'all'
    ? concerns
    : concerns.filter(c => c.severity === filterSeverity);

  const counts = {
    critical: concerns.filter(c => c.severity === 'critical').length,
    high: concerns.filter(c => c.severity === 'high').length,
    medium: concerns.filter(c => c.severity === 'medium').length,
    low: concerns.filter(c => c.severity === 'low').length,
  };

  const aiCount = concerns.filter(c => c.isAiGenerated).length;
  const localCount = concerns.filter(c => !c.isAiGenerated).length;

  return (
    <div className="flex flex-col h-full bg-[#0b1326]">
      {/* Header Stats */}
      <div className="sticky top-0 z-10 bg-[#0b1326] border-b border-[#31394d] px-3 py-2 space-y-2">
        {/* Severity filter chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterChip
            active={filterSeverity === 'all'}
            onClick={() => setFilterSeverity('all')}
            label={`All (${concerns.length})`}
          />
          {counts.critical > 0 && (
            <FilterChip
              active={filterSeverity === 'critical'}
              onClick={() => setFilterSeverity('critical')}
              label={`Critical (${counts.critical})`}
              variant="critical"
            />
          )}
          {counts.high > 0 && (
            <FilterChip
              active={filterSeverity === 'high'}
              onClick={() => setFilterSeverity('high')}
              label={`High (${counts.high})`}
              variant="danger"
            />
          )}
          {counts.medium > 0 && (
            <FilterChip
              active={filterSeverity === 'medium'}
              onClick={() => setFilterSeverity('medium')}
              label={`Med (${counts.medium})`}
              variant="warning"
            />
          )}
          {counts.low > 0 && (
            <FilterChip
              active={filterSeverity === 'low'}
              onClick={() => setFilterSeverity('low')}
              label={`Low (${counts.low})`}
              variant="success"
            />
          )}
        </div>

        {/* Source info */}
        <div className="flex items-center gap-3 text-[10px] font-semibold text-[#64748b] tracking-wide">
          <span className="flex items-center gap-1">
            <Brain size={10} className="text-[#6366f1]" />
            {aiCount} AI-detected
          </span>
          <span className="flex items-center gap-1">
            <Zap size={10} className="text-[#f59e0b]" />
            {localCount} pattern-matched
          </span>
        </div>
      </div>

      {/* Concern Cards */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
            <Shield size={24} className="text-[#10b981]" />
            <span className="text-sm font-semibold text-[#f8fafc]">
              No concerns found
            </span>
            <span className="text-xs text-[#94a3b8]">
              This filter has no matches
            </span>
          </div>
        ) : (
          filtered.map((concern, i) => (
            <motion.div
              key={concern.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <ConcernCard concern={concern} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Concern Card ─────────────────────────────────────────────────────────────

function ConcernCard({ concern }: { concern: ReviewConcern }) {
  const [expanded, setExpanded] = useState(concern.severity === 'critical');

  const severityBg = {
    critical: 'border-[#ef4444]/30 bg-[#7f1d1d]/10',
    high: 'border-[#f59e0b]/30 bg-[#b45309]/10',
    medium: 'border-[#eab308]/30 bg-[#a16207]/10',
    low: 'border-[#10b981]/30 bg-[#064e3b]/10',
  };

  return (
    <div className={cn('rounded border overflow-hidden shadow-sm', severityBg[concern.severity])}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-white/5 transition-colors"
      >
        {/* Icon */}
        <div className={cn('mt-0.5 shrink-0', CONCERN_COLORS[concern.type])}>
          {CONCERN_ICONS[concern.type]}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-[#f8fafc] leading-tight tracking-wide">
              {concern.title}
            </span>
            <RiskBadge level={concern.severity} />
          </div>
          <p className="text-[11px] text-[#94a3b8] font-medium mt-1 leading-relaxed">
            {concern.description}
          </p>

          {/* Confidence bar */}
          <div className="flex items-center gap-2 mt-2.5">
            <span className="text-[10px] font-bold text-[#64748b] tracking-wider uppercase w-16 shrink-0">
              Confidence
            </span>
            <div className="flex-1">
              <ProgressBar
                value={concern.confidence}
                variant={concern.confidence >= 75 ? 'danger' : concern.confidence >= 50 ? 'warning' : 'default'}
                showLabel
              />
            </div>
          </div>
        </div>

        {/* Expand */}
        <div className="shrink-0 mt-0.5 text-[#64748b]">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 space-y-2.5 border-t border-white/5 pt-2.5 bg-black/10">
              {/* Reasoning */}
              <div>
                <div className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1">
                  Reasoning
                </div>
                <p className="text-xs text-[#f8fafc] leading-relaxed font-medium">
                  {concern.reasoning}
                </p>
              </div>

              {/* Affected files */}
              {concern.affectedFiles.length > 0 && (
                <div>
                  <div className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1.5">
                    Affected Files
                  </div>
                  <div className="space-y-1.5">
                    {concern.affectedFiles.map(f => (
                      <code key={f} className="block text-[10px] font-medium text-[#f8fafc] bg-black/20 border border-white/10 rounded px-1.5 py-1 font-mono truncate">
                        {f}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {/* Source badge */}
              <div className="flex items-center gap-1.5 pt-1">
                {concern.isAiGenerated ? (
                  <Badge variant="info" size="sm">
                    <Brain size={10} className="mr-1" />AI detected
                  </Badge>
                ) : (
                  <Badge variant="muted" size="sm">
                    <Zap size={10} className="mr-1" />Pattern matched
                  </Badge>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Filter Chip ──────────────────────────────────────────────────────────────

type ChipVariant = 'default' | 'danger' | 'warning' | 'success' | 'critical';

function FilterChip({
  active,
  onClick,
  label,
  variant = 'default',
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  variant?: ChipVariant;
}) {
  const activeColors: Record<ChipVariant, string> = {
    default: 'bg-[#6366f1] text-white',
    danger: 'bg-[#ef4444] text-white',
    warning: 'bg-[#f59e0b] text-white',
    success: 'bg-[#10b981] text-white',
    critical: 'bg-[#7f1d1d] text-white border border-[#ef4444]/50',
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase transition-all',
        active
          ? activeColors[variant]
          : 'bg-[#131b2e] text-[#94a3b8] hover:bg-[#31394d] hover:text-[#f8fafc] border border-transparent'
      )}
    >
      {label}
    </button>
  );
}
