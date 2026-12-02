import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

// Registro único: los módulos ES se evalúan una sola vez.
gsap.registerPlugin(Flip, ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

// Las animaciones solo se crean bajo `motionQuery()`; con movimiento reducido (del sistema o de
// Configuración) todo queda en su estado final.
export { motionQuery, prefersReducedMotion } from '@/lib/appearance/motion';

export { Flip, gsap, ScrollTrigger, useGSAP };
