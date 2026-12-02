import { normalizeNickname } from '@/lib/account/userProfile';

export type AuthScreen = 'login' | 'register' | 'recovery' | 'reset';
export type AuthField =
  'name' | 'nickname' | 'email' | 'password' | 'confirmPassword' | 'legalConsent' | 'form';
/** Clave de i18n del mensaje de cada campo con error. */
export type FieldErrors<F extends string> = Partial<Record<F, string>>;
export type AuthErrors = FieldErrors<AuthField>;

export type AuthValues = {
  name?: string;
  nickname?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  legalConsent?: boolean;
};

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const NAME_MAX_LENGTH = 80;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value: string) => EMAIL_PATTERN.test(value.trim());

/** Reglas de cada campo, compartidas por el registro, el perfil y completar el perfil. */
export function nameError(value = '') {
  const name = value.trim();
  if (!name) return 'app.auth.errors.required';
  if (name.length > NAME_MAX_LENGTH) return 'app.auth.errors.nameTooLong';
}
export function nicknameError(value = '') {
  if (!value.trim()) return 'app.auth.errors.required';
  if (!normalizeNickname(value)) return 'app.auth.nicknameInvalid';
}
export function passwordError(value = '') {
  if (!value) return 'app.auth.errors.required';
  if (value.length < PASSWORD_MIN_LENGTH) return 'app.auth.errors.passwordShort';
  if (value.length > PASSWORD_MAX_LENGTH) return 'app.auth.errors.passwordLong';
}
function confirmationError(confirmation = '', password = '') {
  if (!confirmation) return 'app.auth.errors.required';
  if (confirmation !== password) return 'app.auth.passwordsMismatch';
}
/** Quita los campos sin error para que `{}` signifique «todo bien». */
function only<F extends string>(errors: Partial<Record<F, string>>): FieldErrors<F> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, value]) => value !== undefined),
  ) as FieldErrors<F>;
}

/** Revisa los campos visibles de cada pantalla y devuelve qué está mal en cada uno. */
export function validateAuth(screen: AuthScreen, values: AuthValues): AuthErrors {
  const errors: AuthErrors = {};
  const password = values.password ?? '';
  if (screen === 'reset')
    return only({
      password: passwordError(password),
      confirmPassword: confirmationError(values.confirmPassword, password),
    });

  const email = values.email?.trim() ?? '';
  if (!email) errors.email = 'app.auth.errors.required';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'app.auth.errors.emailInvalid';
  if (screen === 'recovery') return errors;

  if (!password) errors.password = 'app.auth.errors.required';
  if (screen === 'login') return errors;

  return only({
    ...errors,
    name: nameError(values.name),
    nickname: nicknameError(values.nickname),
    password: passwordError(password),
    confirmPassword: confirmationError(values.confirmPassword, password),
    legalConsent: values.legalConsent ? undefined : 'app.auth.legalConsentRequired',
  });
}

export type ProfileField = 'name' | 'nickname';
/** Perfil: nombre y apodo. */
export function validateProfile(values: { name?: string; nickname?: string }) {
  return only<ProfileField>({
    name: nameError(values.name),
    nickname: nicknameError(values.nickname),
  });
}

export type PasswordChangeField = 'currentPassword' | 'newPassword' | 'confirmPassword' | 'form';
/** Cambio de contraseña desde el perfil: actual, nueva y su confirmación. */
export function validatePasswordChange(values: {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}) {
  return only<PasswordChangeField>({
    currentPassword: values.currentPassword ? undefined : 'app.auth.errors.required',
    newPassword: passwordError(values.newPassword),
    confirmPassword: confirmationError(values.confirmPassword, values.newPassword),
  });
}

/** Lleva cada error de Supabase al campo del cambio de contraseña que corresponde. */
export function passwordChangeErrorFromServer(error: unknown): FieldErrors<PasswordChangeField> {
  const code = (error as { code?: string } | null)?.code ?? '';
  const message = error instanceof Error ? error.message : '';
  if (
    code === 'current_password_mismatch' ||
    code === 'invalid_credentials' ||
    /current password/i.test(message)
  )
    return { currentPassword: 'app.profile.currentPasswordWrong' };
  if (code === 'same_password') return { newPassword: 'app.profile.samePassword' };
  if (code === 'weak_password') return { newPassword: 'app.auth.errors.passwordShort' };
  if (code.startsWith('over_') || /rate limit|for security purposes/i.test(message))
    return { form: 'app.auth.errors.tooManyAttempts' };
  return { form: 'app.profile.passwordFailed' };
}

/** Traduce los errores de Supabase Auth al campo y mensaje que entiende el usuario. */
export function authErrorFromServer(
  error: unknown,
  options: { concealAccountExistence?: boolean } = {},
): AuthErrors {
  const code = (error as { code?: string } | null)?.code ?? '';
  const message = error instanceof Error ? error.message : '';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message))
    return { form: 'app.auth.errors.invalidCredentials' };
  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    /already registered/i.test(message)
  )
    return options.concealAccountExistence
      ? { form: 'app.auth.errors.registrationUnavailable' }
      : { email: 'app.auth.errors.emailTaken' };
  if (code === 'weak_password') return { password: 'app.auth.errors.passwordShort' };
  if (code === 'captcha_failed') return { form: 'app.auth.errors.captchaFailed' };
  if (code === 'email_address_invalid') return { email: 'app.auth.errors.emailInvalid' };
  if (code.startsWith('over_') || /rate limit|for security purposes/i.test(message))
    return { form: 'app.auth.errors.tooManyAttempts' };
  if (code === 'email_not_confirmed') return { form: 'app.auth.errors.emailNotConfirmed' };
  return {};
}
