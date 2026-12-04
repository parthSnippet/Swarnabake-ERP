import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function inferStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    s.includes('completed') ||
    s.includes('passed') ||
    s.includes('accepted') ||
    s.includes('paid') ||
    s.includes('delivered') ||
    s.includes('settled') ||
    s.includes('approved') ||
    s.includes('healthy') ||
    s.includes('active') ||
    s.includes('present') ||
    s.includes('synced')
  ) {
    return 'success';
  }
  if (
    s.includes('expired') ||
    s.includes('rejected') ||
    s.includes('failed') ||
    s.includes('blocked') ||
    s.includes('recall') ||
    s.includes('cancelled') ||
    s.includes('absent') ||
    s.includes('variance') ||
    s.includes('critical')
  ) {
    return 'danger';
  }
  if (
    s.includes('pending') ||
    s.includes('hold') ||
    s.includes('warning') ||
    s.includes('near') ||
    s.includes('today') ||
    s.includes('partial') ||
    s.includes('late') ||
    s.includes('queued') ||
    s.includes('urgent') ||
    s.includes('low')
  ) {
    return 'warning';
  }
  if (
    s.includes('progress') ||
    s.includes('transit') ||
    s.includes('dispatched') ||
    s.includes('confirmed') ||
    s.includes('released') ||
    s.includes('sent') ||
    s.includes('ready') ||
    s.includes('allocation')
  ) {
    return 'info';
  }
  return 'neutral';
}

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-emerald-50 text-[#1A7F37] border-emerald-200',
  warning: 'bg-amber-50 text-[#B35900] border-amber-200',
  danger: 'bg-red-50 text-[#CF222E] border-red-200',
  info: 'bg-blue-50 text-[#1F6FEB] border-blue-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const StatusBadge: React.FC<{ status: string; tone?: StatusTone }> = ({ status, tone }) => {
  const resolved = tone ?? inferStatusTone(status);
  const Icon =
    resolved === 'success'
      ? CheckCircle2
      : resolved === 'danger'
      ? XCircle
      : resolved === 'warning'
      ? AlertTriangle
      : resolved === 'info'
      ? Clock
      : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${TONE_CLASSES[resolved]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
