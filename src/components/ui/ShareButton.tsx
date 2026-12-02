import { useTranslation } from 'react-i18next';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copyLinkWithToast } from '@/components/ui/clipboard';

/**
 * «Compartir» un enlace con el menú de compartir del sistema (WhatsApp, Discord, correo…), en
 * celular y en computadora. Donde el navegador no lo ofrece (Firefox de escritorio), copia el
 * enlace y lo avisa.
 */
export function ShareButton({
  url,
  title,
  className = 'app-button app-button--secondary',
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const share = async () => {
    const data = { title, url };
    if (typeof navigator.share === 'function' && (navigator.canShare?.(data) ?? true)) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        // Cerrar el menú no es un error; si falló de verdad, se copia el enlace.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await copyLinkWithToast(url);
  };
  return (
    <Button type="button" variant="outline" className={className} onClick={() => void share()}>
      <Share2 size={16} aria-hidden="true" />
      {t('app.common.share')}
    </Button>
  );
}
