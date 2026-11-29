/**
 * Enlace para compartir (invitaciones, perfil público). Usa `VITE_PUBLIC_APP_URL` si está
 * configurada (p. ej. la IP local para probar desde un celular); si no, o si no es válida, la
 * dirección desde la que se abrió la app, que en producción ya es el dominio público.
 */
export function publicAppUrl(path: string) {
  try {
    const configuredOrigin = import.meta.env.VITE_PUBLIC_APP_URL?.trim();
    const origin = configuredOrigin ? new URL(configuredOrigin).origin : window.location.origin;
    return new URL(path, origin).toString();
  } catch {
    return new URL(path, window.location.origin).toString();
  }
}
