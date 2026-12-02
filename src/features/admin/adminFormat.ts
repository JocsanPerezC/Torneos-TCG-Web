import { type AppRole, type AuditAction, type AuditEntry } from '@/data/adminRepository';
import { type LoginAccess } from '@/data/adminUsersRepository';
import i18n from '@/i18n';

export const displayDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(i18n.language.startsWith('en') ? 'en-US' : 'es-CR', {
        dateStyle: 'medium',
      }).format(date);
};
export const displayDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? i18n.t('app.admin.noRecords')
    : new Intl.DateTimeFormat(i18n.language.startsWith('en') ? 'en-US' : 'es-CR', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
};
/**
 * La Edge Function guarda el dispositivo y los "no disponible" en español (admin-users,
 * describeUserAgent): se traducen al mostrarlos. Los navegadores y sistemas conocidos son
 * nombres propios y quedan igual.
 */
const STORED_LABELS: Record<string, string> = {
  Escritorio: 'desktop',
  Móvil: 'mobile',
  Tableta: 'tablet',
  'Dispositivo no disponible': 'unknownDevice',
  'Navegador no disponible': 'unknownBrowser',
  'Sistema operativo no disponible': 'unknownSystem',
  'Ubicación no disponible': 'unknownLocation',
  'IP no disponible': 'unknownIp',
};
export function storedLabel(value: string) {
  const key = STORED_LABELS[value];
  return key ? i18n.t(`app.admin.access.stored.${key}`) : value;
}

export const accessOrigin = (access: LoginAccess) =>
  `${storedLabel(access.location)} · ${storedLabel(access.browser)} / ${storedLabel(access.operatingSystem)}`;
export const roleLabel = (role: AppRole) => i18n.t(`app.admin.roles.${role}`);

export const actionLabel = (action: AuditAction) =>
  i18n.t(`app.admin.activity.actions.${action.replace('.', '_')}`);

const isRole = (value: unknown): value is AppRole =>
  value === 'player' || value === 'organizer' || value === 'admin' || value === 'super_admin';

/** Resumen legible del detalle guardado, sin datos sensibles (la base ya los omite). */
export function describeAudit(entry: AuditEntry) {
  const { details } = entry;
  if (entry.action === 'account.role_changed' && isRole(details.from) && isRole(details.to))
    return `${roleLabel(details.from)} → ${roleLabel(details.to)}`;
  if (entry.action === 'account.updated' && Array.isArray(details.fields))
    return i18n.t('app.admin.activity.fieldsChanged', {
      fields: details.fields
        .map((field) => i18n.t(`app.admin.activity.fields.${String(field)}`))
        .join(', '),
    });
  if (entry.action === 'account.suspended' && typeof details.reason === 'string')
    return i18n.t('app.admin.activity.reason', { reason: details.reason });
  if (entry.action === 'account.role_chosen' && isRole(details.role))
    return roleLabel(details.role);
  if (entry.action === 'account.created' && details.provider === 'google')
    return i18n.t('app.admin.activity.withGoogle');
  if (entry.action === 'tournament.finished' && details.automatic === true)
    return i18n.t('app.admin.activity.automaticClose');
  if (entry.action.startsWith('tournament.') && typeof details.owner === 'string' && details.owner)
    return i18n.t('app.admin.activity.owner', { name: details.owner });
  return '';
}
