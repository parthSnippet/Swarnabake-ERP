import React from 'react';

interface Breadcrumb {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: Breadcrumb[];
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, actions }) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 mb-3.5 border-b border-slate-200">
      <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight min-w-0">
        {title}
      </h1>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
};
