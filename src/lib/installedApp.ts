/**
 * La app se abrió instalada (PWA en su propia ventana), no en una pestaña del navegador.
 * `navigator.standalone` es la forma de iOS al abrirla desde la pantalla de inicio.
 */
export function isInstalledApp() {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true;
}
