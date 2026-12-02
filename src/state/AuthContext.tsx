import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useLocation } from 'react-router-dom';
import { hasStoredSession, loadSupabase, supabaseConfigured } from '@/lib/supabase/client';
import type { AppRole } from '@/data/adminRepository';
import { recordLoginAccess, recordLoginFailure } from '@/data/adminUsersRepository';
import { legalConsentStorageKey, type LegalConsent } from '@/lib/account/legal';
import i18n from '@/i18n';
import { normalizeNickname } from '@/lib/account/userProfile';

export type RegistrationRole = 'player' | 'organizer';

/**
 * Último rol conocido de cada cuenta en este dispositivo. Sin conexión no se puede leer el perfil;
 * con esto la app instalada sigue mostrando las pantallas de su rol (por ejemplo, el contador del
 * jugador). Solo decide qué se muestra: los permisos los aplica Supabase.
 */
const roleCacheKey = (userId: string) => `torneos-tcg.role.${userId}`;
const isKnownRole = (value: unknown): value is AppRole =>
  value === 'player' || value === 'organizer' || value === 'admin' || value === 'super_admin';
function cachedRole(userId: string): AppRole | undefined {
  try {
    const value = localStorage.getItem(roleCacheKey(userId));
    return isKnownRole(value) ? value : undefined;
  } catch {
    return undefined;
  }
}
function cacheRole(userId: string, role: AppRole) {
  try {
    localStorage.setItem(roleCacheKey(userId), role);
  } catch {
    // Sin almacenamiento, la app solo pierde el rol sin conexión.
  }
}

// La confirmación por correo está desactivada temporalmente en Supabase.
// Al reactivarla, restablecer el aviso correspondiente en la pantalla de registro.

export type AuthStore = {
  user: User | null;
  role: AppRole | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isPlayer: boolean;
  requiresRoleSelection: boolean;
  requiresLegalConsent: boolean;
  loading: boolean;
  configured: boolean;
  signIn(email: string, password: string, captchaToken?: string): Promise<void>;
  signUp(
    name: string,
    nickname: string,
    email: string,
    password: string,
    consent: LegalConsent,
    captchaToken?: string,
  ): Promise<void>;
  completeRegistrationRole(role: RegistrationRole): Promise<void>;
  isNicknameAvailable(nickname: string): Promise<boolean>;
  /** Valida, comprueba que esté libre y guarda el apodo de la cuenta actual. */
  saveNickname(nickname: string): Promise<string>;
  resetPassword(email: string, captchaToken?: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  acceptLegalConsent(): Promise<void>;
  signOut(): Promise<void>;
};
async function nicknameAvailable(nickname: string) {
  const supabase = await loadSupabase();
  if (!supabase) return true;
  const { data, error } = await supabase.rpc('is_nickname_available', { candidate: nickname });
  if (error) throw error;
  return Boolean(data);
}

/** Páginas que se ven igual con o sin sesión: ahí Supabase no se carga si no hay sesión guardada. */
const PUBLIC_PATHS = ['/', '/trial', '/privacy', '/terms', '/about', '/muestrario'];

/**
 * Si hace falta el cliente de Supabase para la sesión: hay una guardada, la ruta no es pública
 * o la URL trae el retorno de Google o de un correo de confirmación.
 */
function needsAuthClient({
  pathname,
  search,
  hash,
}: {
  pathname: string;
  search: string;
  hash: string;
}) {
  if (!supabaseConfigured) return false;
  if (hasStoredSession()) return true;
  if (/[?&](code|error_description)=/.test(search) || /access_token|error_description/.test(hash))
    return true;
  return !(
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith('/t/') ||
    pathname.startsWith('/u/')
  );
}

const Context = createContext<AuthStore | null>(null);
/** Expuesto para providers de prueba y del muestrario; la app usa AuthProvider. */
export const AuthContext = Context;
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [requiresRoleSelection, setRequiresRoleSelection] = useState(false);
  const [requiresLegalConsent, setRequiresLegalConsent] = useState(false);
  const location = useLocation();
  // Supabase se descarga solo cuando hace falta (ver needsAuthClient); una vez cargado, queda.
  const [wanted, setWanted] = useState(() => needsAuthClient(location));
  const [loading, setLoading] = useState(wanted);
  if (!wanted && needsAuthClient(location)) {
    setWanted(true);
    setLoading(true);
  }
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    let unsubscribe = () => {};
    void loadSupabase()
      .then((client) => {
        if (!active) return;
        if (!client) {
          setLoading(false);
          return;
        }
        const applySession = async (nextUser: User | null) => {
          if (!active) return;
          setUser(nextUser);
          if (!nextUser) {
            setRole(null);
            setRequiresRoleSelection(false);
            setRequiresLegalConsent(false);
            setLoading(false);
            return;
          }
          // Mientras llega el perfil (o si no llega, sin conexión), se usa el último rol conocido:
          // así no aparece por un momento el menú de otro rol.
          const remembered = cachedRole(nextUser.id);
          if (remembered) setRole(remembered);
          const pendingConsent = sessionStorage.getItem(legalConsentStorageKey);
          if (pendingConsent) {
            try {
              const consent = JSON.parse(pendingConsent) as LegalConsent;
              const { error } = await client.rpc('record_legal_consent', {
                accepted_terms_version: consent.termsVersion,
                accepted_privacy_version: consent.privacyVersion,
              });
              if (!error) sessionStorage.removeItem(legalConsentStorageKey);
            } catch {
              // Authentication remains available if the optional post-OAuth write cannot run.
            }
          }
          setLoading(true);
          const { data, error } = await client
            .from('profiles')
            .select('role, role_locked, legal_consent_required, avatar_url, nickname')
            .eq('id', nextUser.id)
            .maybeSingle();
          if (!active) return;
          if (!error && data)
            setUser({
              ...nextUser,
              user_metadata: {
                ...nextUser.user_metadata,
                avatar_url: data.avatar_url,
                nickname: data.nickname,
              },
            });
          const roleSelectionNeeded = !error && data?.role_locked === false;
          setRequiresRoleSelection(roleSelectionNeeded);
          const knownRole = !error && isKnownRole(data?.role) ? data.role : undefined;
          if (knownRole && !roleSelectionNeeded) cacheRole(nextUser.id, knownRole);
          setRole(
            roleSelectionNeeded
              ? null
              : knownRole && knownRole !== 'organizer'
                ? knownRole
                : // Si el perfil no se pudo leer (sin conexión), se usa el último rol conocido.
                  ((error ? cachedRole(nextUser.id) : undefined) ?? 'organizer'),
          );
          setRequiresLegalConsent(Boolean(data?.legal_consent_required));
          setLoading(false);
        };
        void client.auth
          .getSession()
          .then(({ data }) => void applySession(data.session?.user ?? null));
        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_IN') void recordLoginAccess().catch(() => undefined);
          void applySession(session?.user ?? null);
        });
        unsubscribe = () => subscription.unsubscribe();
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [wanted]);
  const value = useMemo<AuthStore>(
    () => ({
      user,
      role,
      isAdmin: role === 'admin' || role === 'super_admin',
      isSuperAdmin: role === 'super_admin',
      isPlayer: role === 'player',
      requiresRoleSelection,
      requiresLegalConsent,
      loading,
      configured: supabaseConfigured,
      async signIn(email, password, captchaToken) {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: { captchaToken },
        });
        // Solo credenciales incorrectas: un captcha fallido o un límite de Auth no son intentos.
        if (error?.code === 'invalid_credentials') void recordLoginFailure(email);
        if (error) throw error;
      },
      isNicknameAvailable: nicknameAvailable,
      async saveNickname(value) {
        const nickname = normalizeNickname(value);
        if (!nickname) throw new Error(i18n.t('app.auth.nicknameInvalid'));
        const supabase = await loadSupabase();
        if (!supabase || !user) return nickname;
        if (!(await nicknameAvailable(nickname))) throw new Error(i18n.t('app.auth.nicknameTaken'));
        const { error } = await supabase.from('profiles').update({ nickname }).eq('id', user.id);
        // 23505: otra cuenta tomó el apodo entre la comprobación y el guardado.
        if (error?.code === '23505') throw new Error(i18n.t('app.auth.nicknameTaken'));
        if (error) throw error;
        setUser((current) =>
          current ? { ...current, user_metadata: { ...current.user_metadata, nickname } } : current,
        );
        return nickname;
      },
      async signUp(name, nickname, email, password, consent, captchaToken) {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name,
              nickname,
              legal_consent: true,
              terms_version: consent.termsVersion,
              privacy_version: consent.privacyVersion,
            },
            emailRedirectTo: `${window.location.origin}/auth/confirmed`,
            captchaToken,
          },
        });
        if (error) throw error;
      },
      async completeRegistrationRole(nextRole) {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.rpc('complete_signup_role', { next_role: nextRole });
        if (error) throw error;
        setRole(nextRole);
        setRequiresRoleSelection(false);
      },
      async resetPassword(email, captchaToken) {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
          captchaToken,
        });
        if (error) throw error;
      },
      async updatePassword(password) {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      },
      async acceptLegalConsent() {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.rpc('record_legal_consent', {
          accepted_terms_version: '2026-09-22',
          accepted_privacy_version: '2026-09-22',
        });
        if (error) throw error;
        setRequiresLegalConsent(false);
      },
      async signOut() {
        const supabase = await loadSupabase();
        if (!supabase) return;
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
    }),
    [user, role, loading, requiresLegalConsent, requiresRoleSelection],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider no disponible');
  return value;
}
