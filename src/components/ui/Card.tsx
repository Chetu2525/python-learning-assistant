import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function Card({ children, className = '', interactive = false }: CardProps) {
  const base =
    'rounded-2xl border border-slate-800/80 bg-[#0e1322]/90 backdrop-blur-sm shadow-[0_8px_30px_rgba(0,0,0,0.28)]';
  const hover = interactive
    ? 'transition-all duration-200 hover:border-violet-500/40 hover:bg-[#12182b] hover:shadow-[0_12px_36px_rgba(99,102,241,0.12)]'
    : '';

  return <div className={`${base} ${hover} ${className}`.trim()}>{children}</div>;
}
