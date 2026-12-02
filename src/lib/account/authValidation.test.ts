import { describe, expect, it } from 'vitest';
import {
  authErrorFromServer,
  passwordChangeErrorFromServer,
  validateAuth,
  validatePasswordChange,
  validateProfile,
} from '@/lib/account/authValidation';

const validRegistration = {
  name: 'Jocsan Pérez',
  nickname: 'Jocsan',
  email: 'jocsan@gmail.com',
  password: 'Clave123',
  confirmPassword: 'Clave123',
  legalConsent: true,
};

describe('validateAuth', () => {
  it('acepta un registro completo', () => {
    expect(validateAuth('register', validRegistration)).toEqual({});
  });

  it('señala cada campo del registro con su propio motivo', () => {
    expect(
      validateAuth('register', {
        name: ' ',
        nickname: 'J',
        email: 'jocsan@gmail',
        password: '123',
        confirmPassword: '124',
        legalConsent: false,
      }),
    ).toEqual({
      name: 'app.auth.errors.required',
      nickname: 'app.auth.nicknameInvalid',
      email: 'app.auth.errors.emailInvalid',
      password: 'app.auth.errors.passwordShort',
      confirmPassword: 'app.auth.passwordsMismatch',
      legalConsent: 'app.auth.legalConsentRequired',
    });
  });

  it('en el inicio de sesión no exige el largo mínimo de la contraseña', () => {
    expect(validateAuth('login', { email: 'a@b.co', password: '1' })).toEqual({});
    expect(validateAuth('login', { email: '', password: '' })).toEqual({
      email: 'app.auth.errors.required',
      password: 'app.auth.errors.required',
    });
  });

  it('la recuperación solo revisa el correo', () => {
    expect(validateAuth('recovery', { email: 'nombre' })).toEqual({
      email: 'app.auth.errors.emailInvalid',
    });
  });

  it('la nueva contraseña requiere confirmación y respeta sus límites', () => {
    expect(validateAuth('reset', { password: '123', confirmPassword: '456' })).toEqual({
      password: 'app.auth.errors.passwordShort',
      confirmPassword: 'app.auth.passwordsMismatch',
    });
    expect(validateAuth('reset', { password: 'Clave123', confirmPassword: 'Clave123' })).toEqual(
      {},
    );
  });
});

describe('authErrorFromServer', () => {
  it('lleva cada error de Supabase a su campo', () => {
    expect(authErrorFromServer({ code: 'invalid_credentials' })).toEqual({
      form: 'app.auth.errors.invalidCredentials',
    });
    expect(authErrorFromServer({ code: 'user_already_exists' })).toEqual({
      email: 'app.auth.errors.emailTaken',
    });
    expect(
      authErrorFromServer({ code: 'user_already_exists' }, { concealAccountExistence: true }),
    ).toEqual({ form: 'app.auth.errors.registrationUnavailable' });
    expect(authErrorFromServer({ code: 'over_email_send_rate_limit' })).toEqual({
      form: 'app.auth.errors.tooManyAttempts',
    });
    expect(authErrorFromServer({ code: 'captcha_failed' })).toEqual({
      form: 'app.auth.errors.captchaFailed',
    });
    expect(authErrorFromServer(new Error('algo raro'))).toEqual({});
  });
});

describe('validateProfile', () => {
  it('acepta nombre y apodo válidos', () => {
    expect(validateProfile({ name: 'Jocsan', nickname: 'Joc' })).toEqual({});
  });

  it('señala nombre vacío y apodo corto en su propio campo', () => {
    expect(validateProfile({ name: '  ', nickname: 'J' })).toEqual({
      name: 'app.auth.errors.required',
      nickname: 'app.auth.nicknameInvalid',
    });
  });
});

describe('validatePasswordChange', () => {
  it('pide cada campo y revisa largo y coincidencia', () => {
    expect(validatePasswordChange({})).toEqual({
      currentPassword: 'app.auth.errors.required',
      newPassword: 'app.auth.errors.required',
      confirmPassword: 'app.auth.errors.required',
    });
    expect(
      validatePasswordChange({
        currentPassword: 'Vieja1234',
        newPassword: '123',
        confirmPassword: '124',
      }),
    ).toEqual({
      newPassword: 'app.auth.errors.passwordShort',
      confirmPassword: 'app.auth.passwordsMismatch',
    });
  });

  it('lleva los errores del servidor al campo que corresponde', () => {
    expect(passwordChangeErrorFromServer({ code: 'current_password_mismatch' })).toEqual({
      currentPassword: 'app.profile.currentPasswordWrong',
    });
    expect(passwordChangeErrorFromServer({ code: 'same_password' })).toEqual({
      newPassword: 'app.profile.samePassword',
    });
    expect(passwordChangeErrorFromServer(new Error('boom'))).toEqual({
      form: 'app.profile.passwordFailed',
    });
  });
});
