import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, motionQuery, useGSAP } from '@/lib/appearance/gsap';

/**
 * La anécdota que la app resuelve. Es el único texto que se enciende con el scroll: palabra
 * por palabra, y desemboca en la ronda de ejemplo. Sin movimiento se lee completa.
 */
export function ScoreStory() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement>(null);
  const lead = t('landing.story.lead');
  const punch = t('landing.story.punch');

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionQuery(), () => {
        gsap.fromTo(
          '.story__word',
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 70%',
              end: 'bottom 60%',
              scrub: true,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [lead, punch], revertOnUpdate: true },
  );

  const words = (text: string) =>
    text.split(' ').map((word, index) => (
      <span className="story__word" key={`${word}-${index}`}>
        {word}{' '}
      </span>
    ));

  return (
    <section ref={sectionRef} className="story">
      <h2 className="story__text">
        <span className="story__lead">{words(lead)}</span>
        <span className="story__punch">{words(punch)}</span>
      </h2>
    </section>
  );
}
