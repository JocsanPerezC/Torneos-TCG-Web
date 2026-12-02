import { useEffect, useRef, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useAuth } from '@/state/AuthContext';
import { gsap, motionQuery, prefersReducedMotion, useGSAP } from '@/lib/appearance/gsap';

export function LandingHeader() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const signedIn = !loading && Boolean(user);
  const primaryTarget = signedIn ? '/dashboard' : '/trial';
  const primaryLabel = signedIn
    ? t('landing.navigation.dashboard')
    : t('landing.navigation.organize');
  const primaryShort = signedIn
    ? t('landing.navigation.dashboard')
    : t('landing.navigation.organizeShort');
  const closeMenu = () => menuRef.current?.removeAttribute('open');
  // Ya estamos en "/": el enlace no navega, así que volvemos arriba manualmente.
  const scrollToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    closeMenu();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  const anchors = [
    ['#como-funciona', t('landing.navigation.howItWorks')],
    ['#para-quien', t('landing.navigation.forWhom')],
    ['#preguntas', t('landing.navigation.faq')],
  ];

  // El menú se cierra con Escape o al tocar fuera de él.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !menuRef.current?.open) return;
      closeMenu();
      menuRef.current.querySelector('summary')?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (menuRef.current?.open && !menuRef.current.contains(event.target as Node)) closeMenu();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionQuery(), () => {
        // Entrada de la marca: el logo cae girando como una carta y el nombre se desliza detrás.
        // clearProps devuelve el control al CSS, que inclina el logo al pasar el puntero.
        gsap
          .timeline({ delay: 0.05, defaults: { clearProps: 'all' } })
          .from('.landing-header__brand img', {
            autoAlpha: 0,
            scale: 0.2,
            rotation: -200,
            duration: 0.65,
            ease: 'back.out(1.7)',
          })
          .from(
            '.landing-header__brand-name',
            { autoAlpha: 0, x: -14, duration: 0.4, ease: 'power3.out' },
            '-=0.3',
          )
          .from(
            '.landing-header__brand-name > span',
            { autoAlpha: 0, y: 10, duration: 0.4, ease: 'back.out(2)' },
            '-=0.2',
          );
        gsap.fromTo(
          '.landing-header__progress',
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { trigger: document.documentElement, start: 0, end: 'max', scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: headerRef },
  );

  return (
    <header ref={headerRef} className="landing-header">
      <div className="landing-header__bar">
        <Link to="/" className="landing-header__brand" onClick={scrollToTop}>
          <img src="/edh-tournaments-icon.svg" alt="" />
          <span className="landing-header__brand-name">
            EDH <span>Tournaments</span>
          </span>
        </Link>
        <nav className="landing-header__links" aria-label={t('landing.navigation.label')}>
          {anchors.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <Link to="/about">{t('landing.navigation.about')}</Link>
        </nav>
        <div className="landing-header__actions">
          <LanguageSelector compact />
          {!signedIn && (
            <Button asChild variant="outline" className="landing-login">
              <Link to="/login">{t('landing.navigation.login')}</Link>
            </Button>
          )}
          <Button asChild className="landing-account">
            <Link to={primaryTarget} aria-label={primaryLabel}>
              <span className="landing-account__full">{primaryLabel}</span>
              <span className="landing-account__short" aria-hidden="true">
                {primaryShort}
              </span>
            </Link>
          </Button>
          <details ref={menuRef} className="landing-menu">
            <summary aria-label={t('landing.navigation.menu')}>
              <i />
              <i />
              <i />
            </summary>
            <div onClick={closeMenu}>
              {anchors.map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
              <Link to="/about">{t('landing.navigation.about')}</Link>
              {!signedIn && <Link to="/login">{t('landing.navigation.login')}</Link>}
              {!signedIn && <Link to="/register">{t('landing.navigation.createAccount')}</Link>}
            </div>
          </details>
        </div>
      </div>
      <span className="landing-header__track" aria-hidden="true">
        <span className="landing-header__progress" />
      </span>
    </header>
  );
}
