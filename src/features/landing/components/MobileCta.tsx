import { useEffect, useState } from 'react';
import { LandingActions } from '@/features/landing/components/LandingActions';

/**
 * En celular, los dos caminos quedan al alcance del pulgar después de la primera pantalla.
 * Se esconde mientras se ve un bloque que ya tiene esos botones (hero, noche, cierre o pie).
 */
export function MobileCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const targets = [
      '.intro__overlay',
      '.intro__final',
      '#como-funciona',
      '#probar',
      '.landing-footer',
    ]
      .map((selector) => document.querySelector(selector))
      .filter((element): element is Element => Boolean(element));
    const showing = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) =>
        entry.isIntersecting ? showing.add(entry.target) : showing.delete(entry.target),
      );
      setVisible(showing.size === 0 && window.scrollY > window.innerHeight * 0.5);
    });
    targets.forEach((target) => observer.observe(target));
    const onScroll = () =>
      setVisible(showing.size === 0 && window.scrollY > window.innerHeight * 0.5);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className={`landing-mobile-cta${visible ? ' is-visible' : ''}`} inert={!visible}>
      <LandingActions compact />
    </div>
  );
}
