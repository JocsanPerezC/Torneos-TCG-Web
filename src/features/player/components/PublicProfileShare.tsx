import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Link2 } from 'lucide-react';
import { loadProfileVisibility } from '@/data/publicProfileRepository';
import type { ProfileVisibility } from '@/domain/publicProfile';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { publicAppUrl } from '@/lib/publicUrl';

/**
 * En "Mis estadísticas": ver y compartir el perfil público si lo es; si es privado, un aviso que
 * lleva a Configuración. Sin la migración del perfil público, no muestra nada.
 */
export function PublicProfileShare({
  profileId,
  nickname,
}: {
  profileId: string;
  nickname: string;
}) {
  const { t } = useTranslation();
  const [visibility, setVisibility] = useState<ProfileVisibility>();

  useEffect(() => {
    let active = true;
    void loadProfileVisibility(profileId).then((value) => {
      if (active) setVisibility(value);
    });
    return () => {
      active = false;
    };
  }, [profileId]);

  if (!visibility) return null;
  if (visibility === 'private')
    return (
      <p className="public-profile-share__hint">
        {t('app.publicProfile.privateHint')}{' '}
        <Link to="/configuracion">{t('app.publicProfile.makePublic')}</Link>
      </p>
    );

  const path = `/u/${encodeURIComponent(nickname)}`;
  const copyLink = async () => {
    const link = publicAppUrl(path);
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('app.publicProfile.linkCopied'));
    } catch {
      showToast(t('app.publicProfile.copyFailed', { link }), true);
    }
  };
  return (
    <div className="public-profile-share">
      <Link className="app-button app-button--secondary" to={path}>
        <Eye size={16} aria-hidden />
        {t('app.publicProfile.view')}
      </Link>
      <Button
        type="button"
        variant="outline"
        className="app-button app-button--secondary"
        onClick={() => void copyLink()}
      >
        <Link2 size={16} aria-hidden />
        {t('app.publicProfile.copyLink')}
      </Button>
    </div>
  );
}
