import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyThemeSetting } from '@/lib/appearance/theme';

/** Aplica el modo oscuro al cambiar de página: el landing y las páginas legales siguen en claro. */
export function ThemeSync() {
  const { pathname } = useLocation();
  useLayoutEffect(() => applyThemeSetting(pathname), [pathname]);
  return null;
}
