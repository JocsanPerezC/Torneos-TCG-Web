import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { loadSupabase } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { currentLegalConsent, legalConsentStorageKey } from '@/lib/account/legal';
import { saveInvitationReturnPath } from '@/lib/account/invitationReturnPath';
import { createNonce, googleClientId, loadGoogleIdentity } from '@/lib/account/googleIdentity';

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M21.35 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.23a4.47 4.47 0 0 1-1.94 2.94v2.79h3.14c1.84-1.69 2.92-4.18 2.92-7.76Z"
      />
      <path
        fill="#34A853"
        d="M12 21.75c2.62 0 4.82-.87 6.43-2.35l-3.14-2.79c-.87.58-1.99.92-3.29.92-2.53 0-4.67-1.71-5.44-4.01H3.32v2.88A9.72 9.72 0 0 0 12 21.75Z"
      />
      <path
        fill="#FBBC05"
        d="M6.56 13.52a5.84 5.84 0 0 1 0-3.76V6.88H3.32a9.74 9.74 0 0 0 0 9.52l3.24-2.88Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.75c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.81 2.82 14.62 1.75 12 1.75A9.72 9.72 0 0 0 3.32 7.1l3.24 2.88c.77-2.3 2.91-4.23 5.44-4.23Z"
      />
    </svg>
  );
}

/**
 * Botón oficial de Google: el inicio de sesión ocurre en esta página y Supabase recibe el token,
 * así que Google no muestra el dominio del proyecto de Supabase.
 */
function GoogleIdentityButton({
  text,
  onCredential,
  onUnavailable,
}: {
  text: 'signin_with' | 'continue_with';
  onCredential: (token: string, nonce: string) => void;
  /** Si el script de Google no carga, el padre vuelve al botón de redirección. */
  onUnavailable: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const { i18n } = useTranslation();
  const callback = useRef(onCredential);
  const unavailable = useRef(onUnavailable);
  useEffect(() => {
    callback.current = onCredential;
    unavailable.current = onUnavailable;
  });
  // Cada nonce sirve para un solo intento: después de usarlo se vuelve a preparar el botón.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([loadGoogleIdentity(), createNonce()])
      .then(([google, nonce]) => {
        const parent = container.current;
        if (!active || !parent || !googleClientId) return;
        google.initialize({
          client_id: googleClientId,
          nonce: nonce.hashed,
          use_fedcm_for_button: true,
          callback: ({ credential }) => {
            callback.current(credential, nonce.raw);
            setAttempt((value) => value + 1);
          },
        });
        parent.replaceChildren();
        google.renderButton(parent, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: Math.min(400, Math.max(200, Math.round(parent.clientWidth))),
          locale: i18n.language,
        });
      })
      .catch(() => {
        if (active) unavailable.current();
      });
    return () => {
      active = false;
    };
  }, [attempt, text, i18n.language]);

  return <div ref={container} className="google-identity-button" />;
}

export function GoogleAuthButton({
  requiresConsent = false,
  consentAccepted = false,
  onConsentRequired,
  captchaToken,
  onCaptchaRequired,
  onCaptchaUsed,
  redirectPath = '/dashboard',
}: {
  requiresConsent?: boolean;
  consentAccepted?: boolean;
  onConsentRequired?: () => void;
  /** Con Turnstile activo en Supabase, el inicio con token también exige el captcha. */
  captchaToken?: string;
  onCaptchaRequired?: () => void;
  onCaptchaUsed?: () => void;
  redirectPath?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [identityFailed, setIdentityFailed] = useState(false);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const captchaRequired = onCaptchaRequired !== undefined;
  // El botón de Google abre su ventana al tocarlo: solo aparece cuando ya no falta nada.
  const ready =
    (!requiresConsent || consentAccepted) && (!captchaRequired || Boolean(captchaToken));

  async function signInWithGoogle() {
    if (requiresConsent && !consentAccepted) {
      onConsentRequired?.();
      return;
    }
    if (googleClientId && !identityFailed && captchaRequired && !captchaToken) {
      onCaptchaRequired?.();
      return;
    }
    const supabase = await loadSupabase().catch(() => null);
    if (!supabase) {
      showToast(t('app.auth.googleUnavailable'), true);
      return;
    }

    setBusy(true);
    try {
      if (requiresConsent)
        sessionStorage.setItem(legalConsentStorageKey, JSON.stringify(currentLegalConsent));
      saveInvitationReturnPath(redirectPath);
      const redirectUrl = new URL(`${window.location.origin}${redirectPath}`);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl.toString(),
        },
      });
      if (error) throw error;
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('app.auth.googleFailed'), true);
      setBusy(false);
    }
  }

  async function signInWithToken(token: string, nonce: string) {
    const supabase = await loadSupabase().catch(() => null);
    if (!supabase) {
      showToast(t('app.auth.googleUnavailable'), true);
      return;
    }
    setBusy(true);
    try {
      // La sesión se abre aquí mismo; AuthContext anota el consentimiento al recibirla.
      if (requiresConsent)
        sessionStorage.setItem(legalConsentStorageKey, JSON.stringify(currentLegalConsent));
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token,
        nonce,
        options: captchaToken ? { captchaToken } : undefined,
      });
      if (error) throw error;
      navigate(redirectPath, { replace: true });
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('app.auth.googleFailed'), true);
      onCaptchaUsed?.();
      setBusy(false);
    }
  }

  const useGoogleButton = Boolean(googleClientId) && !identityFailed && ready;
  return (
    <div className="mt-5">
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-card px-3 text-xs text-muted-foreground">
            {t('app.auth.continueWith')}
          </span>
        </div>
      </div>
      {useGoogleButton ? (
        <>
          <GoogleIdentityButton
            text={requiresConsent ? 'continue_with' : 'signin_with'}
            onCredential={(token, nonce) => void signInWithToken(token, nonce)}
            onUnavailable={() => setIdentityFailed(true)}
          />
          {busy && (
            <p className="mt-2 text-center text-xs text-muted-foreground" role="status">
              {t('app.auth.processing')}
            </p>
          )}
        </>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-full gap-2"
          disabled={busy}
          onClick={() => void signInWithGoogle()}
        >
          <GoogleIcon />
          {busy
            ? t('app.auth.redirectingGoogle')
            : requiresConsent
              ? t('app.auth.continueGoogle')
              : t('app.auth.signInGoogle')}
        </Button>
      )}
    </div>
  );
}
