import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { deleteCurrentUser } from '@/data/adminUsersRepository';
import { signOutQuietly } from '@/data/profileRepository';

// La Edge Function espera siempre ELIMINAR; la palabra visible depende del idioma.
const SERVER_DELETE_CONFIRMATION = 'ELIMINAR';

/** Eliminar la cuenta propia: hay que escribir la palabra de confirmación. */
export function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [confirmation, setConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();
  const confirmed = confirmation === t('app.profile.deleteKeyword');

  const deleteAccount = async () => {
    if (!confirmed) return;
    setDeleting(true);
    setError(undefined);
    try {
      await deleteCurrentUser(SERVER_DELETE_CONFIRMATION);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('app.profile.deleteFailed'));
      setDeleting(false);
      return;
    }
    // Se sale del perfil antes de cerrar sesión; si no, su guarda manda a /login.
    navigate('/', { replace: true });
    await signOutQuietly();
  };

  return (
    <Modal
      title={t('app.profile.deleteTitle')}
      description={t('app.profile.deleteConfirm')}
      onClose={onClose}
    >
      {error && (
        <p role="alert" className="mb-4 text-sm font-semibold text-danger-text">
          {error}
        </p>
      )}
      <label className="block text-sm font-semibold">
        {t('app.profile.deleteTypeConfirmStart')}{' '}
        <span className="profile-delete-keyword">{t('app.profile.deleteKeyword')}</span>{' '}
        {t('app.profile.deleteTypeConfirmEnd')}
        <input
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          className="app-field"
          autoComplete="off"
        />
      </label>
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={deleting}>
          {t('app.common.cancel')}
        </Button>
        <Button
          type="button"
          className="app-button app-button--danger"
          onClick={() => void deleteAccount()}
          disabled={deleting || !confirmed}
        >
          {deleting ? t('app.profile.deleting') : t('app.profile.deleteAction')}
        </Button>
      </div>
    </Modal>
  );
}
