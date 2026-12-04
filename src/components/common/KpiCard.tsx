import React from 'react';
import { Link } from 'react-router-dom';

interface KpiCardProps {
  label: string;
  value: string;
  detail: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  to?: string;
}

const VALUE_TONE: Record<NonNullable<KpiCardProps['tone']>, string> = {
  neutral: 'text-slate-900',
  success: 'text-[#1A7F37]',
  warning: 'text-[#B35900]',
  danger: 'text-[#CF222E]',
  info: 'text-[#1F6FEB]',
};

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, detail, tone = 'neutral', to }) => {
  const inner = (
    <div className="bg-white border border-slate-200 rounded-xl p-4 h-full flex flex-col justify-between hover:border-slate-300 transition-colors">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`text-2xl font-bold tracking-tight tabular-nums mt-2 ${VALUE_TONE[tone]}`}>{value}</p>
      <p className="text-xs text-slate-500 mt-1.5">{detail}</p>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus:ring-2 focus:ring-[#1F6FEB] rounded-xl">
        {inner}
      </Link>
    );
  }
  return inner;
};
