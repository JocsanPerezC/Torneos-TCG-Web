import { useEffect, useState } from 'react';

/**
 * Pantalla completa del navegador (Android y computadoras; Safari de iPhone no la permite para
 * páginas). Mientras dura, se fija la orientación vertical para que el tablero no gire.
 */
export function useFullscreen() {
  const supported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      // Al salir del contador, la app vuelve a su tamaño normal.
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);
  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: 'portrait') => Promise<void>;
      };
      await orientation.lock?.('portrait').catch(() => undefined);
    } catch {
      // El navegador puede negarlo; el contador sigue igual.
    }
  };
  return { supported, active, toggle };
}

/** Evita que la pantalla se apague mientras el contador está abierto. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const request = async () => {
      try {
        if (document.visibilityState === 'visible' && 'wakeLock' in navigator)
          lock = await navigator.wakeLock.request('screen');
      } catch {
        // El navegador puede negarlo (batería baja, sin permiso); el contador sigue funcionando.
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => undefined);
    };
  }, []);
}
