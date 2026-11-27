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
export const accessOrigin = (access: LoginAccess) =>
  `${access.location} · ${access.browser} / ${access.operatingSystem}`;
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
  if (entry.action === 'tournament.deleted' && typeof details.owner === 'string' && details.owner)
    return i18n.t('app.admin.activity.owner', { name: details.owner });
  return '';
}
