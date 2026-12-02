import { loadSupabase } from '@/lib/supabase/client';
import type { AssignableRole } from '@/data/adminRepository';
import i18n from '@/i18n';

export type ManagedUser = {
  id: string;
  email: string;
  displayName: string;
  nickname: string;
  avatarUrl: string | null;
  role: AssignableRole | 'super_admin';
  createdAt: string;
  suspendedAt?: string | null;
  lastAccess: LoginAccess | null;
};
export type LoginAccess = {
  accessedAt: string;
  location: string;
  browser: string;
  operatingSystem: string;
  deviceType: string;
  maskedIp: string;
};
type UserInput = { displayName: string; email: string; password?: string; role: AssignableRole };
/** Al editar también se cambian el apodo y, si se pide, la foto (en base64) o su eliminación. */
type UserUpdate = UserInput & {
  nickname: string;
  avatar?: { data: string; type: string };
  removeAvatar?: boolean;
};

/** La Edge Function responde esto cuando no puede validar la sesión de quien llama. */
const UNAUTHORIZED = 'No autorizado';

async function invokeOnce<T>(body: Record<string, unknown>): Promise<T> {
  const supabase = await loadSupabase();
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (error) {
    // La función responde 400 con { error: motivo }; supabase-js solo expone un
    // mensaje genérico, así que se lee el motivo de la respuesta original.
    const response: unknown = (error as { context?: unknown }).context;
    if (response instanceof Response) {
      const detail = await response
        .clone()
        .json()
        .then(
          (payload: { error?: unknown; message?: unknown }) => payload?.error ?? payload?.message,
        )
        .catch(() => undefined);
      if (detail) throw new Error(String(detail));
    }
    throw error;
  }
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}

/**
 * Llama a la Edge Function. Si no acepta la sesión (el token del navegador ya no es válido en el
 * servidor), la renueva una vez y reintenta; si sigue sin aceptarla, pide volver a iniciar sesión.
 */
async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  try {
    return await invokeOnce<T>(body);
  } catch (reason) {
    if (!(reason instanceof Error) || reason.message !== UNAUTHORIZED) throw reason;
    const supabase = await loadSupabase();
    const { error } = (await supabase?.auth.refreshSession()) ?? { error: true };
    if (!error) {
      try {
        return await invokeOnce<T>(body);
      } catch (retry) {
        if (!(retry instanceof Error) || retry.message !== UNAUTHORIZED) throw retry;
      }
    }
    throw new Error(i18n.t('app.messages.sessionExpired'));
  }
}

export async function listManagedUsers() {
  return (await invoke<{ users: ManagedUser[] }>({ action: 'list' })).users;
}
export async function listManagedUserLoginHistory(id: string) {
  return (await invoke<{ accesses: LoginAccess[] }>({ action: 'history', id })).accesses;
}
export async function recordLoginAccess() {
  await invoke({ action: 'log-login' });
}
export async function createManagedUser(input: Required<UserInput>) {
  await invoke({ action: 'create', ...input });
}
export async function updateManagedUser(id: string, input: UserUpdate) {
  await invoke({ action: 'update', id, ...input });
}
export async function deleteManagedUser(id: string) {
  await invoke({ action: 'delete', id });
}
/** Suspende la cuenta en Supabase Auth: no puede iniciar sesión hasta reactivarla. */
export async function suspendManagedUser(id: string, reason: string) {
  await invoke({ action: 'suspend', id, reason });
}
export async function unsuspendManagedUser(id: string) {
  await invoke({ action: 'unsuspend', id });
}
/**
 * Avisa de un inicio de sesión fallido. Es informativo y sin sesión: si falla, se ignora,
 * para no cambiar el error que ve quien intenta entrar.
 */
export async function recordLoginFailure(email: string) {
  try {
    await invoke({ action: 'log-login-failure', email });
  } catch {
    // El registro de intentos fallidos nunca debe afectar al formulario de acceso.
  }
}
export async function deleteCurrentUser(confirmation: string) {
  await invoke({ action: 'delete-self', confirmation });
}
