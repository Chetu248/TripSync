import { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'teal' | 'coral' | 'navy' | 'emerald' | 'amber' | 'rose' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) => {
  const variants = {
    default: 'bg-sand-200 text-navy-700',
    teal: 'bg-teal-50 text-teal-700 border border-teal-200/60',
    coral: 'bg-coral-50 text-coral-700 border border-coral-200/60',
    navy: 'bg-navy-100 text-navy-800 border border-navy-200/60',
    emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
    amber: 'bg-amber-50 text-amber-700 border border-amber-200/60',
    rose: 'bg-rose-50 text-rose-700 border border-rose-200/60',
    outline: 'border border-navy-200 text-navy-600 bg-transparent',
  };

  const sizes = {
    sm: 'text-[11px] font-semibold px-2 py-0.5 rounded-full',
    md: 'text-xs font-semibold px-2.5 py-1 rounded-full',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 leading-none uppercase tracking-wider select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
