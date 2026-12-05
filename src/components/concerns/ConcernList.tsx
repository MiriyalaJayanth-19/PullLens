import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Shield, Zap, ChevronDown, ChevronUp, Brain
} from 'lucide-react';
import type { ReviewConcern, RiskLevel } from '@/types';
import { Badge, RiskBadge, ProgressBar, FormattedText } from '@/components/ui';
import { cn } from '@/components/ui/utils';

interface ConcernListProps {
  concerns: ReviewConcern[];
}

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
    <div className="flex flex-col h-full bg-[var(--pl-bg)]">
      {/* Header Filter Chips */}
      <div className="sticky top-0 z-10 bg-[var(--pl-bg)] px-3.5 pt-3 pb-2 flex items-center justify-between gap-2 flex-wrap">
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
            />
          )}
          {counts.high > 0 && (
            <FilterChip
              active={filterSeverity === 'high'}
              onClick={() => setFilterSeverity('high')}
              label={`High (${counts.high})`}
            />
          )}
          {counts.medium > 0 && (
            <FilterChip
              active={filterSeverity === 'medium'}
              onClick={() => setFilterSeverity('medium')}
              label={`Med (${counts.medium})`}
            />
          )}
          {counts.low > 0 && (
            <FilterChip
              active={filterSeverity === 'low'}
              onClick={() => setFilterSeverity('low')}
              label={`Low (${counts.low})`}
            />
          )}
        </div>

        <span className="text-[11px] font-mono text-[var(--pl-text-muted)]">
          {aiCount > 0 && localCount > 0
            ? `${aiCount} AI · ${localCount} pattern`
            : localCount > 0
            ? `${localCount} pattern-matched`
            : `${aiCount} AI-detected`}
        </span>
      </div>

      {/* Concern Cards */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-6 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
            <Shield size={24} className="text-[var(--pl-accent)]" />
            <span className="text-sm font-semibold text-[var(--pl-text)]">
              No risks found
            </span>
            <span className="text-xs text-[var(--pl-text-muted)]">
              This filter has no matches
            </span>
          </div>
        ) : (
          filtered.map((concern, i) => (
            <motion.div
              key={concern.id}
              initial={{ opacity: 0, y: 6 }}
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

// ─── Filter Chip ──────────────────────────────────────────────────────────────

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
        active
          ? 'bg-[var(--pl-accent)] border-[var(--pl-accent)] text-white shadow-xs'
          : 'bg-[var(--pl-surface)] border-[var(--pl-border)] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)]'
      )}
    >
      {label}
    </button>
  );
}

// ─── Concern Card ─────────────────────────────────────────────────────────────

function ConcernCard({ concern }: { concern: ReviewConcern }) {
  const [expanded, setExpanded] = useState(concern.severity === 'critical');

  const iconColor =
    concern.severity === 'critical' || concern.severity === 'high'
      ? 'text-[#dc2626]'
      : 'text-[#b45309]';

  return (
    <div className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] overflow-hidden shadow-xs">
      <div
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && setExpanded(!expanded)}
        className="w-full p-3.5 text-left space-y-2.5 cursor-pointer hover:bg-[var(--pl-surface-2)]/30 transition-colors"
      >
        {/* Top Row: Icon + Title + Risk Badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle size={14} className={cn('shrink-0', iconColor)} />
            <span className="text-[13px] font-bold text-[var(--pl-text)] leading-snug">
              {concern.title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <RiskBadge level={concern.severity} />
            <span className="text-[var(--pl-text-muted)]">
              {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </span>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-[var(--pl-text-muted)] leading-relaxed">
          <FormattedText text={concern.description} />
        </p>

        {/* Confidence bar */}
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-bold text-[var(--pl-text-muted)] tracking-wider uppercase shrink-0">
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

        {/* Affected Files preview box */}
        {concern.affectedFiles.length > 0 && (
          <div className="rounded-lg bg-[var(--pl-surface-2)] px-3 py-2 space-y-1">
            <div className="text-[9px] font-bold text-[var(--pl-text-muted)] uppercase tracking-wider">
              {concern.affectedFiles.length === 1 ? 'Affected File' : 'Affected Files'}
            </div>
            {concern.affectedFiles.map(f => (
              <code key={f} className="block text-[11px] font-mono text-[var(--pl-text)] break-all">
                {f}
              </code>
            ))}
          </div>
        )}
      </div>

      {/* Expanded Reasoning */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[var(--pl-border)] space-y-2 bg-[var(--pl-bg)]">
              <div className="text-[10px] font-bold text-[var(--pl-text-muted)] uppercase tracking-wider">
                Reasoning
              </div>
              <p className="text-xs text-[var(--pl-text)] leading-relaxed">
                {concern.reasoning}
              </p>
              <div className="pt-1">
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
