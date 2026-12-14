import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { t } from '../lib/translations';
import type { LangCode } from '../lib/types';

export function KioskButton({
  children,
  onClick,
  variant = 'primary',
  disabled,
  full,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  full?: boolean;
}) {
  const styles = {
    primary:
      'bg-teal-600 text-white shadow-lg shadow-teal-200 hover:bg-teal-700 active:scale-[0.98] disabled:bg-slate-300 disabled:shadow-none',
    ghost:
      'bg-white text-slate-700 border-2 border-slate-200 hover:border-teal-400 hover:text-teal-700 active:scale-[0.98]',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98]',
  }[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-xl font-semibold transition-all duration-200 disabled:cursor-not-allowed ${styles} ${full ? 'w-full' : ''}`}
    >
      {children}
    </button>
  );
}

export function KioskShell({
  lang,
  step,
  total,
  title,
  subtitle,
  children,
  onBack,
  maxWidth = 'max-w-3xl',
}: {
  lang: LangCode;
  step?: number;
  total?: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onBack?: () => void;
  maxWidth?: string;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-teal-50/60">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label={t(lang, 'back')}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            <div>
              <p className="text-lg font-bold tracking-tight text-teal-800">{t(lang, 'title')}</p>
              {step !== undefined && total !== undefined && (
                <p className="text-xs font-medium text-slate-400">
                  {t(lang, 'step')} {step} {t(lang, 'of')} {total}
                </p>
              )}
            </div>
          </div>
          {step !== undefined && total !== undefined && (
            <div className="flex gap-1.5">
              {Array.from({ length: total }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i < step ? 'w-8 bg-teal-600' : i === step ? 'w-8 bg-teal-400' : 'w-4 bg-slate-200'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </header>
      <main className={`mx-auto px-6 py-10 ${maxWidth}`}>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-2 text-lg leading-relaxed text-slate-500">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        <div className="h-16" />
      </main>
    </div>
  );
}

export function FooterNav({
  lang,
  onBack,
  onNext,
  nextDisabled,
  nextLabel,
}: {
  lang: LangCode;
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        {onBack ? (
          <KioskButton variant="ghost" onClick={onBack}>
            <ChevronLeft className="h-5 w-5" /> {t(lang, 'back')}
          </KioskButton>
        ) : (
          <span />
        )}
        {onNext && (
          <KioskButton onClick={onNext} disabled={nextDisabled}>
            {nextLabel ?? t(lang, 'next')} <ChevronRight className="h-5 w-5" />
          </KioskButton>
        )}
      </div>
    </div>
  );
}

export function OptionCard({
  label,
  icon,
  selected,
  onClick,
}: {
  label: string;
  icon?: ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-4 rounded-2xl border-2 px-6 py-5 text-left text-xl font-medium transition-all duration-200 active:scale-[0.98] ${
        selected
          ? 'border-teal-600 bg-teal-50 text-teal-900 shadow-md shadow-teal-100'
          : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40'
      }`}
    >
      {icon && <span className={selected ? 'text-teal-600' : 'text-slate-400'}>{icon}</span>}
      <span className="flex-1">{label}</span>
      <span
        className={`h-6 w-6 rounded-full border-2 transition ${
          selected ? 'border-teal-600 bg-teal-600' : 'border-slate-300'
        }`}
      >
        {selected && (
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </span>
    </button>
  );
}
