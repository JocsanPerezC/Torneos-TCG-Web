import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

/** Cliente con los tipos del esquema (generados con `npm run types:supabase`). */
export type Supabase = SupabaseClient<Database>;

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Hay credenciales públicas: la app usa Supabase. Sin ellas, modo demo con localStorage. */
export const supabaseConfigured = Boolean(url && anonKey);

let loading: Promise<Supabase | null> | undefined;

/**
 * El cliente de Supabase, que se descarga la primera vez que se necesita: así el landing y
 * las páginas públicas no cargan supabase-js. Sin credenciales devuelve `null` (modo demo).
 */
export function loadSupabase(): Promise<Supabase | null> {
  if (!supabaseConfigured) return Promise.resolve(null);
  loading ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient<Database>(url!, anonKey!))
    .catch((error: unknown) => {
      // Si falla la descarga, el próximo intento vuelve a probar.
      loading = undefined;
      throw error;
    });
  return loading;
}

/** Hay una sesión de Supabase guardada en este navegador (se lee sin cargar supabase-js). */
export function hasStoredSession(): boolean {
  try {
    return Object.keys(localStorage).some(
      (key) => key.startsWith('sb-') && key.endsWith('-auth-token'),
    );
  } catch {
    return false;
  }
}
