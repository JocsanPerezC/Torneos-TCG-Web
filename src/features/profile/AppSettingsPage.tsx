import { useState } from 'react';
import { ChevronRight, FileText, Moon, Settings, Sparkles } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useAuth } from '@/state/AuthContext';
import { reduceMotionSetting, setReduceMotionSetting } from '@/lib/appearance/motion';
import { darkModeSetting, setDarkModeSetting } from '@/lib/appearance/theme';
import { PublicProfileSetting } from '@/features/profile/components/PublicProfileSetting';

export function AppSettingsPage() {
  const { t } = useTranslation();
  const { configured, loading, user, isPlayer } = useAuth();
  const [reduceMotion, setReduceMotion] = useState(reduceMotionSetting);
  const [darkMode, setDarkMode] = useState(darkModeSetting);

  if (configured && !loading && !user) return <Navigate to="/login" replace />;
  // Sin Supabase (modo demo) no hay cuenta: la configuración del dispositivo igual se muestra.
  if (loading || (configured && !user))
    return (
      <div className="app-loading-note">
        <i />
        <span>{t('app.common.loading')}</span>
      </div>
    );

  return (
    <section className="mx-auto max-w-2xl app-panel app-settings">
      <h1 className="flex items-center gap-3 text-3xl">
        <Settings className="size-7 shrink-0 text-accent" aria-hidden="true" />
        {t('app.settings.title')}
      </h1>

      <section className="app-settings__group app-settings__group--row">
        <h2>{t('app.settings.language.title')}</h2>
        <LanguageSelector align="start" buttonClassName="min-h-11 px-4 text-sm" />
      </section>

      <section className="app-settings__group" aria-labelledby="settings-appearance">
        <h2 id="settings-appearance">{t('app.settings.appearance.title')}</h2>
        <div className="new-tournament-form__switches house-rule__head">
          <label className="tournament-rule tournament-rule--settings">
            <span className="tournament-rule__copy">
              <Moon aria-hidden />
              <span>
                <strong>{t('app.settings.appearance.darkMode')}</strong>
                <small>{t('app.settings.appearance.darkModeHelp')}</small>
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={darkMode}
              onChange={(event) => {
                setDarkMode(event.target.checked);
                setDarkModeSetting(event.target.checked);
              }}
            />
          </label>
          <label className="tournament-rule tournament-rule--settings">
            <span className="tournament-rule__copy">
              <Sparkles aria-hidden />
              <span>
                <strong>{t('app.settings.appearance.reduceMotion')}</strong>
                <small>{t('app.settings.appearance.reduceMotionHelp')}</small>
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={reduceMotion}
              onChange={(event) => {
                setReduceMotion(event.target.checked);
                setReduceMotionSetting(event.target.checked);
              }}
            />
          </label>
        </div>
      </section>

      <section className="app-settings__group" aria-labelledby="settings-privacy">
        <h2 id="settings-privacy">{t('app.settings.privacy.title')}</h2>
        {/* El perfil público solo existe para jugadores. */}
        {isPlayer && configured && user && <PublicProfileSetting profileId={user.id} />}
        <div className="app-settings__export">
          <div>
            <strong>{t('app.settings.privacy.exportTitle')}</strong>
            <p>{t('app.settings.privacy.exportHelp')}</p>
          </div>
          <Link className="app-button app-button--secondary" to="/mis-datos">
            <FileText size={16} aria-hidden />
            {t('app.settings.privacy.export')}
          </Link>
        </div>
      </section>

      <nav className="app-settings__group" aria-labelledby="settings-more">
        <h2 id="settings-more">{t('app.settings.more.title')}</h2>
        <ul className="app-settings__links">
          <li>
            <Link to="/about" state={{ from: 'settings' }}>
              {t('app.settings.more.about')}
              <ChevronRight aria-hidden />
            </Link>
          </li>
          <li>
            <Link to="/privacy" target="_blank" rel="noreferrer">
              {t('app.settings.more.privacy')}
              <ChevronRight aria-hidden />
            </Link>
          </li>
          <li>
            <Link to="/terms" target="_blank" rel="noreferrer">
              {t('app.settings.more.terms')}
              <ChevronRight aria-hidden />
            </Link>
          </li>
          <li>
            <Link to="/about#about-contact" state={{ from: 'settings' }}>
              {t('app.settings.more.contact')}
              <ChevronRight aria-hidden />
            </Link>
          </li>
        </ul>
      </nav>
    </section>
  );
}
