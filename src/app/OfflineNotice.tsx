import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/**
 * Aviso sin conexión. La app instalada abre sin internet (y el contador funciona), pero los
 * torneos y las estadísticas vienen de Supabase: se explica en vez de mostrar errores sueltos.
 */
export function OfflineNotice() {
  const { t } = useTranslation();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div className="offline-notice" role="status">
      <WifiOff aria-hidden size={16} />
      <span>{t('app.messages.offline')}</span>
    </div>
  );
}
