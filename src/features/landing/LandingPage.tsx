import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/state/AuthContext';
import { isInstalledApp } from '@/lib/installedApp';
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
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!hash) return;
    const frame = window.requestAnimationFrame(() =>
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);
  // En la app instalada, quien ya tiene sesión va a su panel: el landing es para quien llega por
  // la web. Un enlace a una sección (/#preguntas) sí se respeta.
  if (isInstalledApp() && !hash && !loading && user) return <Navigate to="/dashboard" replace />;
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
