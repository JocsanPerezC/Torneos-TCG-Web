import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { ToastViewport } from '@/components/ui/ToastViewport';

/** Cabecera del modo prueba (salir, crear cuenta, idioma) y avisos. */
export function TrialShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen">
      <header className="app-header app-shell-header trial-header">
        <div className="app-shell-header__bar mx-auto max-w-6xl">
          <Link to="/" className="app-shell-header__brand">
            <img src="/edh-tournaments-icon.svg" alt="" />
            EDH <span>Tournaments</span>
          </Link>
          <div className="trial-header__actions">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="app-button--danger trial-header__exit"
            >
              <Link to="/">
                <span className="trial-header__full-label">{t('landing.trial.exit')}</span>
                <span className="trial-header__short-label">{t('landing.trial.exitShort')}</span>
              </Link>
            </Button>
            <Button asChild size="sm" className="trial-header__account">
              <Link to="/register">
                <span className="trial-header__full-label">{t('landing.trial.createAccount')}</span>
                <span className="trial-header__short-label">
                  {t('landing.trial.createAccountShort')}
                </span>
              </Link>
            </Button>
            <LanguageSelector />
          </div>
        </div>
      </header>
      {children}
      <ToastViewport />
    </div>
  );
}
