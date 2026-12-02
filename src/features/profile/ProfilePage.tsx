import { useCallback, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, Camera, Trash2 } from 'lucide-react';
import { supabaseConfigured } from '@/lib/supabase/client';
import {
  nameError,
  nicknameError,
  validateProfile,
  type FieldErrors,
  type ProfileField,
} from '@/lib/account/authValidation';
import { getUserProfile, NICKNAME_MAX_LENGTH, normalizeNickname } from '@/lib/account/userProfile';
import { useObjectUrl } from '@/lib/useObjectUrl';
import { useAuth } from '@/state/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/Avatar';
import { FieldError } from '@/components/ui/FieldError';
import { fieldErrorProps } from '@/components/ui/fieldA11y';
import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  deleteAvatar,
  saveProfile,
  uploadAvatar,
} from '@/data/profileRepository';
import { cropAvatar, type CropSelection } from '@/features/profile/avatarCrop';
import { AvatarCropModal } from '@/features/profile/components/AvatarCropModal';
import { DeleteAccountModal } from '@/features/profile/components/DeleteAccountModal';
import { PasswordSection } from '@/features/profile/components/PasswordSection';

/** Perfil propio: foto, apodo, nombre, contraseña y eliminar la cuenta. */
export function ProfilePage() {
  const { t } = useTranslation();
  const { configured, loading, user, saveNickname, isNicknameAvailable } = useAuth();
  const [message, setMessage] = useState<string>();
  const [errors, setErrors] = useState<FieldErrors<ProfileField>>({});
  const [busy, setBusy] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File>();
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [candidateAvatar, setCandidateAvatar] = useState<File>();
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const closeDelete = useCallback(() => setDeleteOpen(false), []);
  const { name, nickname, avatarUrl } = getUserProfile(user);

  const avatarFileUrl = useObjectUrl(removeAvatar ? undefined : avatarFile);
  const avatarPreview = removeAvatar ? undefined : (avatarFileUrl ?? avatarUrl);

  if (configured && !loading && !user) return <Navigate to="/login" replace />;
  if (loading || !user)
    return (
      <div className="app-loading-note">
        <i />
        <span>{t('app.common.loading')}</span>
      </div>
    );

  const showErrors = (next: FieldErrors<ProfileField>) => {
    setErrors(next);
    const first = next.nickname ? 'nickname' : next.name ? 'displayName' : undefined;
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  // Tras un error, el campo se vuelve a revisar mientras se escribe.
  const recheck = (target: EventTarget) => {
    const { name, value } = target as HTMLInputElement;
    if (name === 'nickname' && errors.nickname)
      setErrors((current) => ({ ...current, nickname: nicknameError(value) }));
    if (name === 'displayName' && errors.name)
      setErrors((current) => ({ ...current, name: nameError(value) }));
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const displayName = String(form.get('displayName') ?? '').trim();
    const nextNickname = String(form.get('nickname') ?? '');
    setMessage(undefined);
    const found = validateProfile({ name: displayName, nickname: nextNickname });
    if (Object.keys(found).length) {
      showErrors(found);
      return;
    }
    setErrors({});
    if (!supabaseConfigured) return;
    setBusy(true);
    try {
      // Primero el apodo: si está ocupado, no se guarda nada más.
      const normalized = normalizeNickname(nextNickname)!;
      if (normalized !== nickname) {
        if (!(await isNicknameAvailable(normalized))) {
          showErrors({ nickname: 'app.auth.nicknameTaken' });
          return;
        }
        await saveNickname(normalized);
      }
      let nextAvatarUrl = removeAvatar ? undefined : avatarUrl;
      if (avatarFile) {
        if (!AVATAR_TYPES.includes(avatarFile.type) || avatarFile.size > AVATAR_MAX_BYTES)
          throw new Error(t('app.profile.avatarInvalid'));
        nextAvatarUrl = await uploadAvatar(user.id, avatarFile);
      } else if (removeAvatar) {
        await deleteAvatar(user.id);
      }
      await saveProfile(user.id, { displayName, avatarUrl: nextAvatarUrl ?? null });
      setMessage(t('app.profile.saved'));
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : t('app.profile.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  const chooseAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? []);
    if (!file) return;
    setCandidateAvatar(file);
    event.target.value = '';
  };

  // La foto se guarda al confirmar el recorte, sin esperar a «Guardar».
  const confirmCrop = async (selection: CropSelection) => {
    if (!candidateAvatar) return;
    setAvatarSaving(true);
    try {
      const file = await cropAvatar(candidateAvatar, selection);
      setAvatarFile(file);
      setRemoveAvatar(false);
      setCandidateAvatar(undefined);
      if (!supabaseConfigured) return;
      await saveProfile(user.id, { avatarUrl: await uploadAvatar(user.id, file) });
      setMessage(t('app.profile.avatarSaved'));
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : t('app.profile.avatarInvalid'));
    } finally {
      setAvatarSaving(false);
    }
  };

  const providers = Array.isArray(user.app_metadata.providers)
    ? user.app_metadata.providers
    : [user.app_metadata.provider];
  const isGoogleOnly = providers.includes('google') && !providers.includes('email');

  return (
    <section className="mx-auto max-w-2xl app-panel">
      <h1 className="flex items-center gap-3 text-3xl">
        <BadgeCheck className="size-7 shrink-0 text-accent" aria-hidden="true" />
        {t('app.profile.title')}
      </h1>
      <form
        ref={formRef}
        className="mt-6 space-y-4"
        noValidate
        onSubmit={save}
        onChange={(event) => recheck(event.target)}
      >
        <div className="profile-avatar-editor">
          <div className="profile-avatar-editor__photo">
            <Avatar name={nickname} src={avatarPreview} className="profile-avatar" />
            <label className="profile-avatar-editor__change">
              <Camera aria-hidden="true" />
              <span>{t('app.profile.changeAvatar')}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} />
            </label>
            {avatarPreview && (
              <button
                type="button"
                className="profile-avatar-editor__remove"
                aria-label={t('app.profile.removeAvatar')}
                title={t('app.profile.removeAvatar')}
                onClick={() => {
                  setAvatarFile(undefined);
                  setRemoveAvatar(true);
                }}
              >
                <Trash2 aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold">
            {t('app.common.nickname')}
            <input
              required
              name="nickname"
              autoComplete="off"
              maxLength={NICKNAME_MAX_LENGTH}
              defaultValue={nickname}
              {...fieldErrorProps(
                'profile-nickname-error',
                errors.nickname,
                'profile-nickname-help',
              )}
              className="app-field"
            />
            <span
              id="profile-nickname-help"
              className="mt-1 block text-xs font-normal text-muted-foreground"
            >
              {t('app.auth.nicknameHelp')}
            </span>
          </label>
          <FieldError id="profile-nickname-error" error={errors.nickname} />
        </div>
        <div>
          <label className="block text-sm font-semibold">
            {t('app.common.name')}
            <input
              required
              name="displayName"
              autoComplete="name"
              defaultValue={name}
              {...fieldErrorProps('profile-name-error', errors.name, 'profile-name-help')}
              className="app-field"
            />
            <span
              id="profile-name-help"
              className="mt-1 block text-xs font-normal text-muted-foreground"
            >
              {t('app.profile.nameHelp')}
            </span>
          </label>
          <FieldError id="profile-name-error" error={errors.name} />
        </div>
        <label className="block text-sm font-semibold">
          {t('app.common.email')}
          <input readOnly value={user.email ?? ''} className="app-field" />
        </label>
        <PasswordSection googleOnly={isGoogleOnly} />
        {message && (
          <p role="status" className="text-sm font-semibold text-muted-foreground">
            {message}
          </p>
        )}
        <div className="flex justify-end">
          <Button disabled={busy} className="app-button app-button--primary">
            {busy ? t('app.profile.saving') : t('app.common.save')}
          </Button>
        </div>
        <section className="profile-danger-zone" aria-labelledby="delete-account-title">
          <div>
            <h2 id="delete-account-title">{t('app.profile.deleteTitle')}</h2>
            <p>{t('app.profile.deleteDescription')}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="app-button app-button--danger"
            onClick={() => setDeleteOpen(true)}
          >
            {t('app.profile.deleteAction')}
          </Button>
        </section>
      </form>
      {candidateAvatar && (
        <AvatarCropModal
          file={candidateAvatar}
          saving={avatarSaving}
          onCancel={() => setCandidateAvatar(undefined)}
          onConfirm={(selection) => void confirmCrop(selection)}
        />
      )}
      {deleteOpen && <DeleteAccountModal onClose={closeDelete} />}
    </section>
  );
}
