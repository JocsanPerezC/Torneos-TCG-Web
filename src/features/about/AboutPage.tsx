import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Copy, ExternalLink, Store, Swords, Users } from 'lucide-react';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { copyWithToast } from '@/components/ui/clipboard';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { LandingFooter } from '@/features/landing/components/LandingFooter';

/** Mismo correo de contacto que publica la Política de privacidad. */
const CONTACT_EMAIL = 'jocsanperezcoto@gmail.com';
const GITHUB_URL = 'https://github.com/JocsanPerezC';

type Audience = { title: string; text: string };

/** "Acerca de": qué hace la app, para quién es y cómo escribir para adoptarla. */
export function AboutPage() {
  const { t } = useTranslation();
  const audiences = t('landing.about.audiences', { returnObjects: true }) as unknown as Audience[];
  const features = t('landing.about.features', { returnObjects: true }) as unknown as string[];
  const audienceIcons = [Swords, Users, Store];
  // Copiar es más útil que mailto: muchos no tienen un programa de correo configurado.
  const { hash, state } = useLocation();
  // Desde Configuración, "Volver" regresa ahí; si no, al inicio.
  const fromSettings = (state as { from?: string } | null)?.from === 'settings';
  useEffect(() => {
    if (!hash) return;
    const frame = window.requestAnimationFrame(() =>
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);
  const copyEmail = async () => {
    const copiedEmail = await copyWithToast(
      CONTACT_EMAIL,
      t('landing.about.emailCopied'),
      t('landing.about.emailCopyFailed', { email: CONTACT_EMAIL }),
    );
    if (!copiedEmail) return;
    setCopied(true);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="landing-theme min-h-screen">
      <header className="about-page__bar">
        <Link to="/" className="landing-header__brand">
          <img src="/edh-tournaments-icon.svg" alt="" />
          <span>
            EDH <b>Tournaments</b>
          </span>
        </Link>
        <LanguageSelector />
      </header>
      <main className="about-page">
        <Link to={fromSettings ? '/configuracion' : '/'} className="about-page__back">
          <ArrowLeft size={16} aria-hidden />
          {t(fromSettings ? 'landing.about.backToSettings' : 'landing.about.back')}
        </Link>
        <section className="about-page__intro" aria-labelledby="about-title">
          <h1 id="about-title">{t('landing.about.title')}</h1>
          <p className="about-page__lead">{t('landing.about.lead')}</p>
          <div className="about-page__actions">
            <Link className="app-button app-button--primary" to="/trial">
              {t('landing.about.tryIt')}
            </Link>
            <Link className="app-button app-button--secondary" to="/register">
              {t('landing.navigation.createAccount')}
            </Link>
          </div>
        </section>

        <section className="about-page__section" aria-labelledby="about-who">
          <h2 id="about-who">{t('landing.about.whoTitle')}</h2>
          <ul className="about-page__audiences">
            {audiences.map((audience, index) => {
              const Icon = audienceIcons[index] ?? Users;
              return (
                <li key={audience.title}>
                  <Icon aria-hidden />
                  <h3>{audience.title}</h3>
                  <p>{audience.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="about-page__section" aria-labelledby="about-features">
          <h2 id="about-features">{t('landing.about.featuresTitle')}</h2>
          <ul className="about-page__features">
            {features.map((feature) => (
              <li key={feature}>
                <Check aria-hidden />
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section
          className="about-page__section about-page__contact"
          aria-labelledby="about-contact"
        >
          <h2 id="about-contact">{t('landing.about.contactTitle')}</h2>
          <p>{t('landing.about.adoptText')}</p>
          <p>{t('landing.about.contactText')}</p>
          <div className="about-page__actions">
            <button
              type="button"
              className="app-button app-button--primary"
              aria-label={t('landing.about.copyEmail', { email: CONTACT_EMAIL })}
              onClick={() => void copyEmail()}
            >
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              {CONTACT_EMAIL}
            </button>
            <a
              className="app-button app-button--secondary"
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
            >
              {t('landing.about.github')}
              <ExternalLink size={14} aria-hidden />
            </a>
          </div>
          <p className="about-page__maker">{t('landing.about.maker')}</p>
        </section>
      </main>
      <LandingFooter />
      <ToastViewport />
    </div>
  );
}
