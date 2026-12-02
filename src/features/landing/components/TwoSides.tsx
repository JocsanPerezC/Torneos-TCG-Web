import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/state/AuthContext';
import { gsap, motionQuery, useGSAP } from '@/lib/appearance/gsap';

/** Módulos de un QR de ejemplo (decorativo): 11 × 11 con las tres esquinas de posición. */
const QR = [
  '11111010111',
  '10001001101',
  '10101011001',
  '10001000110',
  '11111010101',
  '00000011010',
  '11010110111',
  '01101001001',
  '10110111101',
  '01001100011',
  '11101011011',
];

const STANDINGS = [
  { name: 'Lina', color: 'blue', points: 11 },
  { name: 'Marco', color: 'green', points: 9 },
  { name: 'Sofía', color: 'violet', points: 8 },
];

/** Quien organiza y quien juega: lo que cada uno se lleva, con una escena propia. */
export function TwoSides() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const sectionRef = useRef<HTMLElement>(null);
  const organizer = [1, 2, 3, 4].map((item) => t(`landing.sides.organizer${item}`));
  const player = [1, 2, 3].map((item) => t(`landing.sides.player${item}`));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionQuery(), () => {
        gsap.from('.sides-chat > *', {
          autoAlpha: 0,
          y: 18,
          duration: 0.45,
          ease: 'power2.out',
          stagger: 0.35,
          scrollTrigger: { trigger: '.sides-chat', start: 'top 75%', once: true },
        });
        gsap.from('.sides-player__seat', {
          autoAlpha: 0,
          x: -36,
          rotation: -12,
          duration: 0.6,
          ease: 'back.out(1.6)',
          scrollTrigger: { trigger: '.sides-player', start: 'top 70%', once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="para-quien" className="sides">
      <div className="sides__inner">
        <header className="sides__header">
          <h2>{t('landing.sides.title')}</h2>
          <p>{t('landing.sides.description')}</p>
        </header>
        <div className="sides__grid">
          <article className="sides__side sides__side--organizer">
            <div className="sides-chat" role="img" aria-label={t('landing.sides.chatLabel')}>
              <p className="sides-chat__bubble">
                <b>Marco</b>
                {t('landing.sides.chatQuestion')}
              </p>
              <div className="sides-chat__bubble sides-chat__bubble--mine">
                <span className="sides-chat__link">
                  <span className="sides-chat__link-head">
                    <strong>{t('landing.sides.chatLinkTitle')}</strong>
                    <small>{t('landing.sides.chatLinkMeta')}</small>
                  </span>
                  <ol>
                    {STANDINGS.map((row, index) => (
                      <li key={row.name}>
                        <span>{index + 1}</span>
                        <span className={`night-token night-token--${row.color}`}>
                          {row.name[0]}
                        </span>
                        <strong>{row.name}</strong>
                        <output>{row.points}</output>
                      </li>
                    ))}
                  </ol>
                </span>
                <span className="sides-chat__url">edh-tournaments.vercel.app/t/sabado</span>
              </div>
              <p className="sides-chat__bubble">
                <b>Sofía</b>
                {t('landing.sides.chatReply')}
              </p>
            </div>
            <h3>{t('landing.sides.organizerTitle')}</h3>
            <ul className="sides__list">
              {organizer.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="landing-actions sides__actions">
              <Button asChild>
                <Link to={!loading && user ? '/dashboard' : '/trial'}>
                  {!loading && user
                    ? t('landing.navigation.dashboard')
                    : t('landing.navigation.organize')}
                </Link>
              </Button>
            </div>
          </article>
          <article className="sides__side sides__side--player">
            <div className="sides-player" role="img" aria-label={t('landing.sides.playerLabel')}>
              <figure className="sides-player__qr">
                <svg viewBox="0 0 11 11" aria-hidden="true" shapeRendering="crispEdges">
                  {QR.flatMap((row, y) =>
                    [...row].map((cell, x) =>
                      cell === '1' ? (
                        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
                      ) : null,
                    ),
                  )}
                </svg>
                <figcaption>{t('landing.sides.qrCaption')}</figcaption>
              </figure>
              <span className="sides-player__seat">
                <span className="night-token night-token--yellow">{t('landing.sides.you')[0]}</span>
                {t('landing.sides.you')}
              </span>
              <div className="sides-player__deck">
                <small>{t('landing.sides.deck')}</small>
                <strong>Atraxa</strong>
                <span className="deck-pips" aria-hidden="true">
                  {['W', 'U', 'B', 'G'].map((color) => (
                    <i key={color} className={`deck-pip deck-pip--${color}`} />
                  ))}
                </span>
                <span className="sides-player__source">Moxfield</span>
              </div>
              <div className="sides-player__life">
                <small>{t('landing.sides.life')}</small>
                <span>
                  <Minus aria-hidden="true" />
                  <strong>40</strong>
                  <Plus aria-hidden="true" />
                </span>
              </div>
            </div>
            <h3>{t('landing.sides.playerTitle')}</h3>
            <ul className="sides__list">
              {player.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="landing-actions sides__actions">
              {!loading && user ? (
                <Button asChild>
                  <Link to="/unirse">{t('landing.navigation.join')}</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link to="/register">{t('landing.navigation.createAccount')}</Link>
                </Button>
              )}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
