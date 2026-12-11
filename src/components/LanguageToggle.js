'use client';

import { useLanguage } from '@/context/LanguageContext';

export function LanguageToggle({ className = '' }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-md border border-light-outline-variant bg-light-surface-container p-0.5 shrink-0 ${className}`}
      role="group"
      aria-label="Language Toggle"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`min-h-[36px] px-2.5 sm:px-3 rounded-sm font-label text-label-sm transition-colors ${
          lang === 'en'
            ? 'bg-forest-green text-on-forest-green shadow-xs'
            : 'text-light-on-surface hover:bg-white'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLang('ur')}
        aria-pressed={lang === 'ur'}
        className={`min-h-[36px] px-2.5 sm:px-3 rounded-sm font-label text-label-sm transition-colors ${
          lang === 'ur'
            ? 'bg-forest-green text-on-forest-green shadow-xs'
            : 'text-light-on-surface hover:bg-white'
        }`}
      >
        اردو
      </button>
    </div>
  );
}
