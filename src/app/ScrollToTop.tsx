import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Al cambiar de página, la nueva empieza arriba (el enrutador conserva el scroll de la anterior).
 * No lo hace al volver con Atrás o Adelante, para que el navegador recupere la posición, ni
 * cuando el enlace apunta a una sección (#ancla).
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType === 'POP' || hash) return;
    window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);
  return null;
}
