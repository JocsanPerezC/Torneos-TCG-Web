import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyRound } from 'lucide-react';
import {
  passwordChangeErrorFromServer,
  PASSWORD_MAX_LENGTH,
  validatePasswordChange,
  type FieldErrors,
  type PasswordChangeField,
} from '@/lib/account/authValidation';
import { supabaseConfigured } from '@/lib/supabase/client';
import { changePassword } from '@/data/profileRepository';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/FieldError';
import { fieldErrorProps } from '@/components/ui/fieldA11y';

type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';
const FIELDS = [
  ['currentPassword', 'current-password'],
  ['newPassword', 'new-password'],
  ['confirmPassword', 'new-password'],
] as const;

/** Cambio de contraseña del perfil. Las cuentas solo de Google no tienen contraseña propia. */
export function PasswordSection({ googleOnly }: { googleOnly: boolean }) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<Field, string>>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FieldErrors<PasswordChangeField>>({});
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);

  const focusError = (found: FieldErrors<PasswordChangeField>) => {
    const first = FIELDS.map(([field]) => field).find((field) => found[field]);
    if (first) document.getElementById(`profile-${first}`)?.focus();
  };

  // Al corregir un campo con error, se vuelve a revisar ese campo (y la confirmación).
  const edit = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    setUpdated(false);
    if (!errors[field] && !(field === 'newPassword' && errors.confirmPassword)) return;
    const found = validatePasswordChange(next);
    setErrors((current) => ({
      ...current,
      [field]: found[field],
      ...(field === 'newPassword' && current.confirmPassword
        ? { confirmPassword: found.confirmPassword }
        : {}),
      form: undefined,
    }));
  };

  const submit = async () => {
    setUpdated(false);
    const found = validatePasswordChange(values);
    setErrors(found);
    if (Object.keys(found).length) {
      focusError(found);
      return;
    }
    if (!supabaseConfigured) return;
    setBusy(true);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setUpdated(true);
    } catch (reason) {
      const mapped = passwordChangeErrorFromServer(reason);
      setErrors(mapped);
      focusError(mapped);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl bg-secondary p-4" aria-labelledby="password-title">
      <div className="flex items-center gap-2">
        <KeyRound size={18} className="text-accent" aria-hidden="true" />
        <h2 id="password-title" className="font-bold">
          {t('app.profile.passwordTitle')}
        </h2>
      </div>
      {googleOnly ? (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t('app.profile.googlePasswordDescription')}
        </p>
      ) : (
        <div className="mt-4 grid gap-3">
          {FIELDS.map(([field, autoComplete]) => (
            <div key={field}>
              <label className="block text-sm font-semibold">
                {t(
                  field === 'confirmPassword'
                    ? 'app.profile.confirmNewPassword'
                    : `app.profile.${field}`,
                )}
                <input
                  id={`profile-${field}`}
                  value={values[field]}
                  onChange={(event) => edit(field, event.target.value)}
                  type="password"
                  autoComplete={autoComplete}
                  maxLength={PASSWORD_MAX_LENGTH}
                  {...fieldErrorProps(`profile-${field}-error`, errors[field])}
                  className="app-field"
                />
              </label>
              <FieldError id={`profile-${field}-error`} error={errors[field]} />
            </div>
          ))}
          {errors.form && (
            <p role="alert" className="text-sm font-semibold text-danger-text">
              {t(errors.form)}
            </p>
          )}
          {updated && (
            <p role="status" className="text-sm font-semibold text-accent">
              {t('app.profile.passwordUpdated')}
            </p>
          )}
          <div>
            <Button
              type="button"
              disabled={busy}
              className="app-button app-button--primary"
              onClick={() => void submit()}
            >
              {busy ? t('app.profile.changingPassword') : t('app.profile.changePassword')}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
