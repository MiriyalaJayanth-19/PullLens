import React from 'react';
import type { RiskLevel } from '@/types';
import { cn } from './utils';

// ─── Badge ────────────────────────────────────────────────────────────────────

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'critical' | 'info' | 'muted';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[var(--pl-accent-soft)] text-[var(--pl-accent-soft-text)]',
  success: 'bg-[#d1fae5] text-[#065f46]',
  warning: 'bg-[#fef3c7] text-[#92400e]',
  danger: 'bg-[#fee2e2] text-[#991b1b]',
  critical: 'bg-[#991b1b] text-white',
  info: 'bg-[var(--pl-accent-soft)] text-[var(--pl-accent-soft-text)]',
  muted: 'bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] border border-[var(--pl-border)]',
};

export function Badge({ variant = 'default', size = 'sm', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-semibold tracking-wide',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const config: Record<RiskLevel, { variant: BadgeVariant; label: string }> = {
    low: { variant: 'success', label: 'Low Risk' },
    medium: { variant: 'warning', label: 'Medium Risk' },
    high: { variant: 'danger', label: 'High Risk' },
    critical: { variant: 'critical', label: 'Critical' },
  };
  const { variant, label } = config[level];
  return <Badge variant={variant}>{label}</Badge>;
}

// ─── Button ───────────────────────────────────────────────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--pl-accent)] hover:bg-[var(--pl-accent-hover)] text-white border border-transparent shadow-sm active:scale-[0.98]',
  secondary:
    'bg-[var(--pl-surface)] hover:bg-[var(--pl-surface-2)] text-[var(--pl-text)] border border-[var(--pl-border)] active:scale-[0.98] shadow-xs',
  ghost:
    'bg-transparent hover:bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] border border-transparent active:scale-[0.98]',
  danger:
    'bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-transparent shadow-sm active:scale-[0.98]',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-xs rounded-lg',
  md: 'h-8 px-3 text-sm rounded-lg',
  lg: 'h-10 px-4 text-sm rounded-xl',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-semibold transition-all cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--pl-accent)]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : icon}
      {children}
    </button>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-6 h-6' };
  return (
    <svg
      className={cn('animate-spin text-current', sizes[size])}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-md bg-[var(--pl-surface-2)]',
        'before:absolute before:inset-0 before:-translate-x-full',
        'before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent',
        'before:animate-shimmer',
        className
      )}
    />
  );
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────

interface ProgressBarProps {
  value: number; // 0–100
  max?: number;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
  showLabel?: boolean;
}

const progressVariants = {
  default: 'bg-[#4f46e5]',
  success: 'bg-[#10b981]',
  warning: 'bg-[#f59e0b]',
  danger: 'bg-[#ef4444]',
};

export function ProgressBar({ value, max = 100, variant = 'default', className, showLabel }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex-1 h-1.5 bg-[var(--pl-surface-2)] rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', progressVariants[variant])}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-[11px] font-mono font-medium text-[var(--pl-text-muted)] w-8 text-right">
          {Math.round(percent)}%
        </span>
      )}
    </div>
  );
}

// ─── Divider ──────────────────────────────────────────────────────────────────

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px bg-[var(--pl-border)]', className)} />;
}

// ─── Formatted Text (inline `code` support) ──────────────────────────────────

export function FormattedText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
          <code
            key={i}
            className="font-mono text-[11px] bg-[var(--pl-surface-2)] text-[var(--pl-text)] px-1 py-0.5 rounded"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </span>
  );
}

// ─── Tooltip (simple) ─────────────────────────────────────────────────────────

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  className?: string;
}

export function Tooltip({ content, children, className }: TooltipProps) {
  return (
    <div className={cn('relative group', className)}>
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-semibold text-[var(--pl-text)] bg-[var(--pl-surface)] border border-[var(--pl-border)] rounded-md whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-md">
        {content}
      </div>
    </div>
  );
}
