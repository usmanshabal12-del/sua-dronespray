'use client';

import Link from 'next/link';

export function EmptyState({ icon: Icon, title, description, actionLabel, actionHref, onAction }) {
  return (
    <div className="bg-light-surface-container-lowest border border-dashed border-light-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center justify-center gap-gutter-md">
      {Icon && (
        <div className="w-14 h-14 rounded-full bg-light-primary-container text-forest-green flex items-center justify-center">
          <Icon className="w-7 h-7" aria-hidden="true" />
        </div>
      )}
      <div className="flex flex-col gap-1 max-w-md">
        <h3 className="font-headline text-headline-sm text-light-on-surface">{title}</h3>
        <p className="font-body text-body-md text-light-on-surface-variant">{description}</p>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
