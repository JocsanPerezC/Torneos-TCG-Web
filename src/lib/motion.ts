/**
 * Movimiento reducido: el ajuste del sistema o "Reducir animaciones" en Configuración (se guarda
 * en este navegador). Con la opción activa, `html.reduce-motion` apaga las animaciones de CSS
 * (ver responsive.css) y las de JavaScript consultan `prefersReducedMotion()`.
 */
const STORAGE_KEY = 'torneos-tcg.reduce-motion';

export function reduceMotionSetting(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Pone o quita la clase en `<html>` según la opción guardada. Se llama al arrancar la app. */
export function applyMotionSetting() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('reduce-motion', reduceMotionSetting());
}

export function setReduceMotionSetting(on: boolean) {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento, la opción dura hasta recargar.
  }
  if (typeof document !== 'undefined')
    document.documentElement.classList.toggle('reduce-motion', on);
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return (
    reduceMotionSetting() ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/**
 * Consulta para `gsap.matchMedia`: las animaciones solo se crean bajo ella. Con la opción de la
 * app activa, no coincide nunca ("not all") y todo queda en su estado final.
 */
export function motionQuery() {
  return reduceMotionSetting() ? 'not all' : '(prefers-reduced-motion: no-preference)';
}
