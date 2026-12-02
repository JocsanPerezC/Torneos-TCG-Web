import { loadSupabase } from '@/lib/supabase/client';

/** Datos del perfil propio: foto (en Storage), nombre visible y contraseña. */

const AVATAR_BUCKET = 'profile-avatars';
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

async function client() {
  const supabase = await loadSupabase();
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

const avatarPath = (userId: string) => `${userId}/avatar`;

/** Sube la foto y devuelve su dirección pública, con una versión para que no salga la anterior en caché. */
export async function uploadAvatar(userId: string, file: File) {
  const supabase = await client();
  const storage = supabase.storage.from(AVATAR_BUCKET);
  const { error } = await storage.upload(avatarPath(userId), file, {
    upsert: true,
    contentType: file.type,
  });
  if (error) throw error;
  return `${storage.getPublicUrl(avatarPath(userId)).data.publicUrl}?v=${Date.now()}`;
}

export async function deleteAvatar(userId: string) {
  const supabase = await client();
  const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([avatarPath(userId)]);
  if (error) throw error;
}

/**
 * Guarda el nombre (si viene) y la foto en `profiles` y en los datos de la sesión. Una foto `null`
 * queda guardada así a propósito: sin ella, la sesión volvería a la foto de Google.
 */
export async function saveProfile(
  userId: string,
  changes: { displayName?: string; avatarUrl: string | null },
) {
  const supabase = await client();
  const name = changes.displayName === undefined ? {} : { display_name: changes.displayName };
  const [{ error: profileError }, { error: authError }] = await Promise.all([
    supabase
      .from('profiles')
      .update({ ...name, avatar_url: changes.avatarUrl })
      .eq('id', userId),
    supabase.auth.updateUser({ data: { ...name, avatar_url: changes.avatarUrl } }),
  ]);
  if (profileError) throw profileError;
  if (authError) throw authError;
}

/** Cambia la contraseña; Supabase comprueba la actual. */
export async function changePassword(currentPassword: string, newPassword: string) {
  const supabase = await client();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
    current_password: currentPassword,
  });
  if (error) throw error;
}

/** Cierra la sesión sin fallar si Supabase no responde (por ejemplo, tras borrar la cuenta). */
export async function signOutQuietly() {
  const supabase = await loadSupabase().catch(() => null);
  await supabase?.auth.signOut().catch(() => undefined);
}
