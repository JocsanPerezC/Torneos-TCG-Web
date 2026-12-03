import { Check, ChevronDown, Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supportedLanguages } from '@/i18n';

type LanguageSelectorProps = {
  align?: 'start' | 'end';
  direction?: 'up' | 'down';
  buttonClassName?: string;
  compact?: boolean;
};

export function LanguageSelector({
  align = 'end',
  direction = 'down',
  buttonClassName = '',
  compact = false,
}: LanguageSelectorProps) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);
  const language = i18n.resolvedLanguage ?? i18n.language;

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!selectorRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', closeWithEscape);
    };
  }, []);

  return (
    <div ref={selectorRef} className="relative inline-flex">
      <button
        type="button"
        aria-label={t('language.label')}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-border-strong bg-card px-2.5 py-1.5 text-xs font-bold text-foreground transition-all motion-safe:hover:-translate-y-0.5 hover:border-foreground hover:bg-secondary hover:shadow-[var(--app-shadow-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${buttonClassName}`}
      >
        <Languages size={15} aria-hidden="true" />
        <span>{compact ? language.slice(0, 2).toUpperCase() : t(`language.${language}`)}</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t('language.label')}
          className={`absolute ${align === 'start' ? 'left-0' : 'right-0'} ${direction === 'up' ? 'bottom-[calc(100%+0.5rem)]' : 'top-[calc(100%+0.5rem)]'} z-50 min-w-36 overflow-hidden rounded-[var(--app-radius-md)] border-[1.5px] border-border-strong bg-card p-1.5 shadow-[var(--app-shadow-lg)]`}
        >
          {supportedLanguages.map((code) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={language === code}
              onClick={() => {
                void i18n.changeLanguage(code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${language === code ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-secondary'}`}
            >
              <span>{t(`language.${code}`)}</span>
              {language === code && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
