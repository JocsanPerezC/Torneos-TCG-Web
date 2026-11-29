import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Faq } from '@/features/landing/components/Faq';
import { FinalCta } from '@/features/landing/components/FinalCta';
import { IntroScene } from '@/features/landing/components/IntroScene';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { MobileCta } from '@/features/landing/components/MobileCta';
import { NightScroll } from '@/features/landing/components/NightScroll';
import { PodPlanner } from '@/features/landing/components/PodPlanner';
import { ScoreStory } from '@/features/landing/components/ScoreStory';
import { TwoSides } from '@/features/landing/components/TwoSides';

export function LandingPage() {
  // Al llegar con "/#preguntas" (desde el pie de otra página), baja a esa sección cuando ya está
  // dibujada; el navegador no puede hacerlo solo porque el landing se carga después.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const frame = window.requestAnimationFrame(() =>
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  return (
    <div className="landing-theme landing-scroll min-h-screen">
      <LandingHeader />
      <main>
        <IntroScene />
        <ScoreStory />
        <NightScroll />
        <PodPlanner />
        <TwoSides />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
      <MobileCta />
    </div>
  );
}
