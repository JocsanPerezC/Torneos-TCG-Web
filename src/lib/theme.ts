/**
 * Modo oscuro: "Modo oscuro" en Configuración (se guarda en este navegador). Con la opción activa,
 * `html.dark` cambia los tokens de color (ver base.css). El landing, Acerca de y las páginas legales
 * siguen en claro. `public/theme-init.js` repite esta lógica antes de que cargue la app, para que
 * la página no se vea clara un instante; si cambias la clave o las rutas, cámbialas también ahí.
 */
const STORAGE_KEY = 'torneos-tcg.theme';
const LIGHT_ONLY_PATHS = ['/', '/about', '/privacy', '/terms'];
const THEME_COLORS = { light: '#fcfaec', dark: '#1a1813' };

export function darkModeSetting(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

/** Pone o quita `html.dark` según la opción guardada y la ruta. Se llama al cambiar de página. */
export function applyThemeSetting(pathname: string) {
  if (typeof document === 'undefined') return;
  const dark = darkModeSetting() && !LIGHT_ONLY_PATHS.includes(pathname);
  document.documentElement.classList.toggle('dark', dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light);
}

export function setDarkModeSetting(on: boolean) {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, 'dark');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento, la opción dura hasta recargar.
  }
  if (typeof window !== 'undefined') applyThemeSetting(window.location.pathname);
}
