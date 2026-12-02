import type { ReactNode } from 'react';
import i18n from '@/i18n';
import { showToast } from '@/components/ui/toast';

/** Copia un texto al portapapeles; devuelve si el navegador lo permitió. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Copia un texto y lo avisa con un aviso emergente de éxito o de error. */
export async function copyWithToast(text: string, success: ReactNode, failure: ReactNode) {
  const copied = await copyText(text);
  showToast(copied ? success : failure, !copied);
  return copied;
}

/** Copia un enlace; si no se puede, el aviso muestra el enlace para copiarlo a mano. */
export function copyLinkWithToast(
  link: string,
  success: ReactNode = i18n.t('app.common.linkCopied'),
) {
  return copyWithToast(link, success, i18n.t('app.common.copyLinkFailed', { link }));
}
