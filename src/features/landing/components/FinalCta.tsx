import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/state/AuthContext';
import { gsap, motionQuery, useGSAP } from '@/lib/appearance/gsap';

const SEATS = [
  { name: 'Lina', color: 'blue' },
  { name: 'Marco', color: 'green' },
  { name: 'Sofía', color: 'violet' },
  { name: 'Tomás', color: 'red' },
];

/** El cierre vuelve al tapete del principio: cuatro asientos ocupados y uno libre para ti. */
export function FinalCta() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const sectionRef = useRef<HTMLElement>(null);
  const title = t('landing.cta.title');
  const signedIn = !loading && Boolean(user);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionQuery(), () => {
        gsap
          .timeline({
            scrollTrigger: { trigger: sectionRef.current, start: 'top 70%', once: true },
          })
          .from('.last-call__word', {
            autoAlpha: 0,
            y: 40,
            rotation: () => gsap.utils.random(-8, 8),
            duration: 0.5,
            ease: 'back.out(1.8)',
            stagger: 0.06,
          })
          .from(
            '.last-call__seat:not(.last-call__seat--yours)',
            { autoAlpha: 0, y: -24, duration: 0.4, ease: 'back.out(1.6)', stagger: 0.08 },
            '-=0.2',
          )
          .from(
            '.last-call__seat--yours',
            { autoAlpha: 0, scale: 0.85, duration: 0.5, ease: 'back.out(1.8)' },
            '-=0.1',
          );
      });
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [title], revertOnUpdate: true },
  );

  return (
    <section ref={sectionRef} id="probar" className="last-call">
      <div className="last-call__inner">
        <h2 aria-label={title}>
          {title.split(' ').map((word, index) => (
            <span className="last-call__word" aria-hidden="true" key={`${word}-${index}`}>
              {word}
            </span>
          ))}
        </h2>
        <p className="last-call__description">{t('landing.cta.description')}</p>
        <div className="last-call__table" role="group" aria-label={t('landing.cta.tableLabel')}>
          <span className="last-call__oval" aria-hidden="true" />
          {SEATS.map((seat, index) => (
            <span
              key={seat.name}
              className={`last-call__seat last-call__seat--${index + 1}`}
              aria-hidden="true"
            >
              <span className={`night-token night-token--${seat.color}`}>{seat.name[0]}</span>
              {seat.name}
            </span>
          ))}
          <div className="last-call__seat last-call__seat--yours">
            <span className="last-call__seat-label">{t('landing.cta.yourSeat')}</span>
            {signedIn ? (
              <Button asChild size="lg">
                <Link to="/dashboard">{t('landing.navigation.dashboard')}</Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link to="/trial">{t('landing.navigation.organize')}</Link>
                </Button>
                <Link className="last-call__account" to="/register">
                  {t('landing.cta.accountLink')}
                </Link>
              </>
            )}
          </div>
        </div>
        <p className="last-call__note">{t('landing.cta.sideNote')}</p>
      </div>
    </section>
  );
}
