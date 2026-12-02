import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Skull } from 'lucide-react';
import { LandingActions } from '@/features/landing/components/LandingActions';
import { Flip, gsap, motionQuery, prefersReducedMotion, useGSAP } from '@/lib/appearance/gsap';

type Seat = { name: string; kills: number; points: number; seat: string; color: string };

const START: Seat[] = [
  { name: 'Lina', kills: 2, points: 11, seat: 'north', color: 'blue' },
  { name: 'Marco', kills: 1, points: 9, seat: 'east', color: 'green' },
  { name: 'Sofía', kills: 0, points: 8, seat: 'south', color: 'violet' },
  { name: 'Tomás', kills: 1, points: 6, seat: 'west', color: 'red' },
];

/** Tiendas que ya usan la app (nombres propios, sin traducir). */
const STORES = ['ARRLEYY TCG CENTER', 'Imperium hobby store'];

const MASK_FROM = 6000;
const MASK_TO = 26;

const byStanding = (a: Seat, b: Seat) => b.points - a.points || b.kills - a.kills;

/** Inclinación de cada palabra del título al caer, como cartas repartidas sobre la mesa. */
const DEAL_TILT = [-10, 7, -5, 9, -7];

export function IntroScene() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLOListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const [seats, setSeats] = useState(START);
  const [bump, setBump] = useState({ name: '', count: 0 });
  const standings = [...seats].sort(byStanding);
  const rankOf = (name: string) => standings.findIndex((seat) => seat.name === name) + 1;

  // Tocar un asiento suma una kill (y un punto); la mini clasificación se reordena sola.
  const addKill = (name: string) => {
    if (boardRef.current && !prefersReducedMotion())
      flipState.current = Flip.getState(boardRef.current.children);
    setSeats((current) =>
      current.map((seat) =>
        seat.name === name ? { ...seat, kills: seat.kills + 1, points: seat.points + 1 } : seat,
      ),
    );
    setBump((current) => ({ name, count: current.count + 1 }));
  };

  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, { duration: 0.45, ease: 'power2.inOut' });
    flipState.current = null;
  }, [seats]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionQuery(), () => {
        const masked = sectionRef.current?.querySelector<HTMLElement>('.intro__masked');
        if (!masked) return;
        const mask = { t: 0 };
        const applyMask = () =>
          masked.style.setProperty(
            '--intro-mask',
            `${MASK_FROM * (MASK_TO / MASK_FROM) ** mask.t}vh`,
          );
        applyMask();
        gsap.set('.intro__logo', { autoAlpha: 0 });
        gsap.set('.intro__final > *', { autoAlpha: 0, y: 28 });

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 1,
            },
          })
          .fromTo('.intro__scene', { scale: 1.1 }, { scale: 1, duration: 0.82 }, 0)
          .to('.intro__overlay', { autoAlpha: 0, y: -40, duration: 0.12 }, 0.02)
          .to(mask, { t: 1, duration: 0.7, onUpdate: applyMask }, 0.12)
          .to('.intro__logo', { autoAlpha: 1, duration: 0.04 }, 0.8)
          .to(masked, { autoAlpha: 0, duration: 0.05 }, 0.83)
          .to('.intro__logo', { rotation: -7, ease: 'power2.out', duration: 0.08 }, 0.84)
          .to(['.intro__logo', masked], { y: '-12vh', ease: 'power2.inOut', duration: 0.08 }, 0.84)
          .to(
            '.intro__final > *',
            { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.05, stagger: 0.02 },
            0.88,
          );

        // Entrada del título: las palabras se reparten como cartas, las letras del acento se
        // voltean como naipes y la segunda línea cae como un sello.
        gsap
          .timeline({ delay: 0.1 })
          .from('.intro__kicker', {
            autoAlpha: 0,
            y: -16,
            scale: 0.85,
            duration: 0.45,
            ease: 'back.out(2)',
          })
          .from(
            '.intro__word',
            {
              autoAlpha: 0,
              yPercent: 90,
              rotation: (index: number) => DEAL_TILT[index % DEAL_TILT.length],
              duration: 0.5,
              ease: 'back.out(1.5)',
              stagger: 0.06,
            },
            '-=0.25',
          )
          .from(
            '.intro__char',
            {
              autoAlpha: 0,
              rotationY: -90,
              transformPerspective: 400,
              duration: 0.35,
              ease: 'power3.out',
              stagger: 0.04,
            },
            '-=0.4',
          )
          .from(
            '.intro__headline-second',
            { autoAlpha: 0, scale: 1.35, rotation: -4, duration: 0.4, ease: 'back.out(2.5)' },
            '-=0.15',
          );

        // Cada tanto, las letras del acento hacen una ola corta.
        gsap.timeline({ delay: 3, repeat: -1, repeatDelay: 5 }).to('.intro__char', {
          y: '-0.12em',
          duration: 0.18,
          ease: 'power1.out',
          stagger: 0.05,
          yoyo: true,
          repeat: 1,
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="intro">
      <div className="intro__stage">
        <div className="intro__masked">
          <div className="intro__scene" role="group" aria-label={t('landing.intro.seatsLabel')}>
            <span className="intro__oval" aria-hidden="true" />
            {seats.map((seat) => {
              const rank = rankOf(seat.name);
              const bumped = bump.name === seat.name;
              return (
                <button
                  type="button"
                  key={seat.name}
                  className={`intro-seat intro-seat--${seat.seat} intro-seat--${seat.color}${
                    rank === 1 ? ' is-leading' : ''
                  }`}
                  aria-label={t('landing.intro.seatAction', {
                    name: seat.name,
                    rank,
                    points: seat.points,
                  })}
                  onClick={() => addKill(seat.name)}
                >
                  <span className="intro-seat__token" aria-hidden="true">
                    {seat.name[0]}
                  </span>
                  <span className="intro-seat__info" aria-hidden="true">
                    <strong>{seat.name}</strong>
                    <small key={bumped ? bump.count : 0} className={bumped ? 'is-bumped' : ''}>
                      <Skull aria-hidden="true" />
                      {t('landing.intro.kills', { count: seat.kills })}
                    </small>
                  </span>
                  <b key={bumped ? bump.count : 0} className={bumped ? 'is-bumped' : ''}>
                    {seat.points}
                  </b>
                  <i className="intro-seat__rank" aria-hidden="true">
                    #{rank}
                  </i>
                </button>
              );
            })}
            <ol ref={boardRef} className="intro-board" aria-hidden="true">
              {standings.map((seat, index) => (
                <li key={seat.name} data-flip-id={seat.name}>
                  <span>{index + 1}</span>
                  <span className={`night-token night-token--${seat.color}`}>{seat.name[0]}</span>
                  <strong>{seat.name}</strong>
                  <output>{seat.points}</output>
                </li>
              ))}
            </ol>
          </div>
          <div className="intro__overlay">
            <p className="intro__kicker">
              <span aria-hidden="true">✦</span> {t('landing.intro.kicker')}
            </p>
            {/* Palabras y letras en piezas para animarlas; el nombre accesible es la frase entera. */}
            <h1
              className="intro__headline"
              aria-label={`${t('landing.intro.titleBefore')}${t('landing.intro.titleAccent')}${t(
                'landing.intro.titleAfter',
              )} ${t('landing.intro.titleSecond')}`}
            >
              <span aria-hidden="true">
                {t('landing.intro.titleBefore')
                  .trim()
                  .split(/\s+/)
                  .map((word, index) => (
                    <span key={index}>
                      <span className="intro__word">{word}</span>{' '}
                    </span>
                  ))}
                <span className="intro__word">
                  <em>
                    {[...t('landing.intro.titleAccent')].map((char, index) => (
                      <span key={index} className="intro__char">
                        {char}
                      </span>
                    ))}
                  </em>
                  {t('landing.intro.titleAfter')}
                </span>
              </span>{' '}
              <span className="intro__headline-second" aria-hidden="true">
                {t('landing.intro.titleSecond')}
              </span>
            </h1>
            <LandingActions className="intro__actions" />
            <p className="intro__try-note">{t('landing.intro.tryNote')}</p>
            <p className="intro__tap-hint" aria-hidden="true">
              {t('landing.intro.tapHint')}
            </p>
            <span className="intro__hint" aria-hidden="true">
              {t('landing.intro.scrollHint')}
              <svg viewBox="0 0 24 24">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </div>
        </div>
        <img className="intro__logo" src="/edh-tournaments-icon.svg" alt="" />
        <div className="intro__final">
          <p className="intro__brand">
            EDH <span>Tournaments</span>
          </p>
          <p className="intro__description">{t('landing.intro.description')}</p>
          <LandingActions className="intro__actions intro__actions--final" />
          <p className="intro__trusted">
            {t('landing.intro.trustedBy')} <strong>{STORES[0]}</strong>{' '}
            {t('landing.intro.trustedJoin')} <strong>{STORES[1]}</strong>
          </p>
        </div>
      </div>
    </section>
  );
}
