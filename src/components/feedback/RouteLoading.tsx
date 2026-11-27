import { useTranslation } from 'react-i18next';

/**
 * Mientras se descarga el código de una pantalla. El CSS lo muestra recién a los 300 ms:
 * con buena conexión no llega a verse y no parpadea.
 */
export function RouteLoading() {
  const { t } = useTranslation();
  return (
    <div className="app-route-loading">
      <div className="app-loading-note" role="status">
        <i aria-hidden="true" />
        <span>{t('app.common.loading')}</span>
      </div>
    </div>
  );
}
