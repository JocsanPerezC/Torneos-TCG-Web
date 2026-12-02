/**
 * Botón oficial de Google ("Sign in with Google"). El inicio de sesión ocurre en la propia página
 * y Supabase recibe el token con `signInWithIdToken`, así que Google nunca muestra el dominio del
 * proyecto de Supabase. Sin `VITE_GOOGLE_CLIENT_ID`, la app usa la redirección de siempre.
 */
export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || undefined;

export interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    nonce?: string;
    use_fedcm_for_button?: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      width?: number;
      locale?: string;
    },
  ): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

let loader: Promise<GoogleIdentity> | undefined;

/** Carga el script de Google una sola vez. */
export function loadGoogleIdentity() {
  loader ??= new Promise<GoogleIdentity>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () =>
      window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new Error('Google Identity Services no está disponible.'));
    script.onerror = () => {
      loader = undefined;
      reject(new Error('No se pudo cargar el inicio de sesión de Google.'));
    };
    document.head.appendChild(script);
  });
  return loader;
}

/**
 * Nonce de un solo uso: Google recibe su hash SHA-256 y Supabase el valor original, para
 * comprobar que el token se emitió para este intento.
 */
export async function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return { raw, hashed };
}
