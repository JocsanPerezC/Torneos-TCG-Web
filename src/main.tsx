import { createRoot } from 'react-dom/client';
// Fredoka alojada en la app (antes Google Fonts): sin bloquear el primer dibujo ni depender de otro dominio.
import '@fontsource-variable/fredoka';
import '@/index.css';
import '@/i18n';
import App from '@/app/App';
import { reloadForStaleChunk } from '@/lib/chunkReload';
import { applyMotionSetting } from '@/lib/appearance/motion';

// "Reducir animaciones" de Configuración, antes del primer dibujo.
applyMotionSetting();

// Fallos al precargar dependencias de un chunk (ver también lazyNamed en AppRouter).
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForStaleChunk()) event.preventDefault();
});

createRoot(document.getElementById('root')!).render(<App />);
