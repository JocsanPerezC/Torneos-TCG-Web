import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Globe, Link2 } from 'lucide-react';
import { loadProfileVisibility, saveProfileVisibility } from '@/data/publicProfileRepository';
import type { ProfileVisibility } from '@/domain/publicProfile';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { publicAppUrl } from '@/lib/publicUrl';

/**
 * "Perfil público" en Perfil: el jugador decide si /u/:apodo muestra sus estadísticas. Es
 * privado por defecto y se guarda al cambiar el interruptor. Si la migración del perfil público
 * aún no está aplicada, no se muestra.
 */
export function PublicProfileSetting({
  profileId,
  nickname,
}: {
  profileId: string;
  nickname: string;
}) {
  const { t } = useTranslation();
  const [visibility, setVisibility] = useState<ProfileVisibility>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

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
  const isPublic = visibility === 'public';
  const path = `/u/${encodeURIComponent(nickname)}`;

  const toggle = async (next: ProfileVisibility) => {
    setSaving(true);
    setError(undefined);
    try {
      await saveProfileVisibility(profileId, next);
      setVisibility(next);
      showToast(
        t(next === 'public' ? 'app.profile.publicProfileOn' : 'app.profile.publicProfileOff'),
      );
    } catch {
      setError(t('app.profile.publicProfileFailed'));
    } finally {
      setSaving(false);
    }
  };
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
    <section className="profile-public" aria-labelledby="public-profile-title">
      <div className="new-tournament-form__switches house-rule__head">
        <label className="tournament-rule tournament-rule--public-profile">
          <span className="tournament-rule__copy">
            <Globe aria-hidden />
            <span>
              <strong id="public-profile-title">{t('app.profile.publicProfileTitle')}</strong>
              <small>
                {isPublic
                  ? t('app.profile.publicProfileOnHelp')
                  : t('app.profile.publicProfileOffHelp')}
              </small>
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={isPublic}
            disabled={saving}
            aria-describedby="public-profile-note"
            onChange={(event) => void toggle(event.target.checked ? 'public' : 'private')}
          />
        </label>
      </div>
      <p id="public-profile-note" className="profile-public__note">
        {t('app.profile.publicProfileNote')}
      </p>
      {isPublic && (
        <div className="profile-public__actions">
          <Link className="app-button app-button--secondary" to={path}>
            <Eye size={16} aria-hidden />
            {t('app.profile.viewPublicProfile')}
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
      )}
      {error && (
        <p role="alert" className="app-field-error">
          {error}
        </p>
      )}
    </section>
  );
}
