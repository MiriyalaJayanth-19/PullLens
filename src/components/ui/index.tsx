import React from 'react';
import type { RiskLevel, FileCategory } from '@/types';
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
  default: 'bg-[#6366f1]/20 text-[#818dfb]',
  success: 'bg-[#10b981]/20 text-[#34d399]',
  warning: 'bg-[#f59e0b]/20 text-[#fcd34d]',
  danger: 'bg-[#ef4444]/20 text-[#fca5a5]',
  critical: 'bg-[#7f1d1d] text-[#fca5a5] border border-[#ef4444]/50',
  info: 'bg-[#6366f1]/20 text-[#818dfb]',
  muted: 'bg-[#131b2e] text-[#94a3b8] border border-[#31394d]',
};

export function Badge({ variant = 'default', size = 'sm', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded font-bold tracking-wide',
        size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const config: Record<RiskLevel, { variant: BadgeVariant; label: string; dot: string }> = {
    low: { variant: 'success', label: 'Low Risk', dot: 'bg-[#10b981]' },
    medium: { variant: 'warning', label: 'Medium Risk', dot: 'bg-[#f59e0b]' },
    high: { variant: 'danger', label: 'High Risk', dot: 'bg-[#ef4444]' },
    critical: { variant: 'critical', label: 'Critical', dot: 'bg-[#ef4444]' },
  };
  const { variant, label, dot } = config[level];
  return (
    <Badge variant={variant}>
      <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5 shadow-sm', dot)} />
      {label}
    </Badge>
  );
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
    'bg-[#6366f1] hover:bg-[#4f46e5] text-white border border-transparent shadow-sm active:scale-95',
  secondary:
    'bg-[#131b2e] hover:bg-[#31394d] text-[#f8fafc] border border-[#31394d] active:scale-95 shadow-sm',
  ghost:
    'bg-transparent hover:bg-[#131b2e] text-[#94a3b8] hover:text-[#f8fafc] border border-transparent active:scale-95',
  danger:
    'bg-[#ef4444] hover:bg-[#dc2626] text-white border border-transparent shadow-sm active:scale-95',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-7 px-2 text-xs rounded',
  md: 'h-8 px-3 text-sm rounded',
  lg: 'h-10 px-4 text-sm rounded',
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
        'inline-flex items-center gap-1.5 font-bold transition-all cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#6366f1]',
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
  const sizes = { sm: 'w-3 h-3', md: 'w-4 h-4', lg: 'w-6 h-6' };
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
        'relative overflow-hidden rounded bg-[#131b2e]',
        'before:absolute before:inset-0 before:-translate-x-full',
        'before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent',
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
  default: 'bg-[#6366f1]',
  success: 'bg-[#10b981]',
  warning: 'bg-[#f59e0b]',
  danger: 'bg-[#ef4444]',
};

export function ProgressBar({ value, max = 100, variant = 'default', className, showLabel }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex-1 h-1.5 bg-[#131b2e] rounded-full overflow-hidden border border-[#31394d]/50">
        <div
          className={cn('h-full rounded-full transition-all duration-500 shadow-sm', progressVariants[variant])}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-[10px] font-bold text-[#94a3b8] w-7 text-right tracking-wider">
          {Math.round(percent)}%
        </span>
      )}
    </div>
  );
}

// ─── Divider ──────────────────────────────────────────────────────────────────

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px bg-[#31394d]', className)} />;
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
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-bold tracking-wide text-[#f8fafc] bg-[#131b2e] border border-[#31394d] rounded whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
        {content}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#131b2e]" />
      </div>
    </div>
  );
}
