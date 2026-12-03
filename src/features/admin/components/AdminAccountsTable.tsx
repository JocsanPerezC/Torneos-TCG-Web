import type { AdminProfile } from '@/data/adminRepository';
import type { ManagedUser } from '@/data/adminUsersRepository';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import {
  accessOrigin,
  storedLabel,
  displayDate,
  displayDateTime,
  roleLabel,
} from '@/features/admin/adminFormat';
import type { AccountSortKey, SortState } from '@/features/admin/adminStats';
import { SortHeader } from '@/features/admin/components/AdminTable';
import i18n from '@/i18n';

export function AdminAccountsTable({
  profiles,
  managedUsersById,
  isSuperAdmin,
  currentUserId,
  sort,
  onSort,
  onOpen,
  onEdit,
  onDelete,
}: {
  profiles: AdminProfile[];
  managedUsersById: Map<string, ManagedUser>;
  isSuperAdmin: boolean;
  currentUserId?: string;
  sort: SortState<AccountSortKey>;
  onSort: (key: AccountSortKey) => void;
  onOpen: (profile: AdminProfile) => void;
  onEdit: (profile: AdminProfile) => void;
  onDelete: (profile: AdminProfile) => void;
}) {
  const header = (key: AccountSortKey, label: string) => (
    <SortHeader label={label} sortKey={key} sort={sort} onSort={onSort} />
  );
  return (
    <div className="admin-table-wrap">
      <table className="admin-table min-w-[1080px]">
        <thead>
          <tr>
            {header('nombre', i18n.t('app.admin.accounts.organizer'))}
            <th scope="col">{i18n.t('app.admin.accounts.email')}</th>
            {header('rol', i18n.t('app.admin.accounts.role'))}
            {header('registro', i18n.t('app.admin.accounts.registeredAt'))}
            {isSuperAdmin ? (
              header('acceso', i18n.t('app.admin.accounts.lastAccess'))
            ) : (
              <th scope="col">{i18n.t('app.admin.accounts.lastAccess')}</th>
            )}
            <th scope="col">{i18n.t('app.admin.accounts.origin')}</th>
            <th scope="col">{i18n.t('app.admin.accounts.id')}</th>
            <th scope="col" className="is-end">
              {i18n.t('app.common.actions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((profile) => {
            const managed = managedUsersById.get(profile.id);
            const lastAccess = managed?.lastAccess;
            const accessText = !isSuperAdmin
              ? i18n.t('app.admin.restricted')
              : lastAccess
                ? displayDateTime(lastAccess.accessedAt)
                : i18n.t('app.admin.noRecords');
            const originText = !isSuperAdmin
              ? i18n.t('app.admin.restricted')
              : lastAccess
                ? accessOrigin(lastAccess)
                : i18n.t('app.admin.noRecords');
            return (
              <tr key={profile.id}>
                <td>
                  <button
                    type="button"
                    className="admin-account admin-link"
                    aria-label={i18n.t('app.admin.accounts.openDetail', {
                      name: profile.displayName,
                    })}
                    onClick={() => onOpen(profile)}
                  >
                    <Avatar
                      name={profile.nickname || profile.displayName}
                      src={profile.avatarUrl}
                      className="admin-account__avatar"
                    />
                    <span>
                      <strong>{profile.displayName}</strong>
                      {profile.nickname && <small>{profile.nickname}</small>}
                    </span>
                  </button>
                </td>
                <td className="admin-muted max-w-56 truncate" title={managed?.email}>
                  {managed?.email ?? '—'}
                </td>
                <td>
                  <span
                    className={
                      profile.role !== 'organizer'
                        ? 'rounded-md bg-primary px-2 py-1 text-xs font-bold text-primary-foreground'
                        : 'rounded-md bg-secondary px-2 py-1 text-xs font-semibold'
                    }
                  >
                    {roleLabel(profile.role)}
                  </span>
                  {profile.suspendedAt && (
                    <span className="admin-pill is-suspended ml-2">
                      {i18n.t('app.admin.accounts.suspended')}
                    </span>
                  )}
                </td>
                <td className="admin-muted whitespace-nowrap">{displayDate(profile.createdAt)}</td>
                <td className="admin-muted whitespace-nowrap">{accessText}</td>
                <td
                  className="admin-muted max-w-64 truncate"
                  title={
                    isSuperAdmin && lastAccess
                      ? `${accessOrigin(lastAccess)} · ${storedLabel(lastAccess.deviceType)}`
                      : originText
                  }
                >
                  {originText}
                </td>
                <td className="admin-muted max-w-44 truncate font-mono text-xs" title={profile.id}>
                  {profile.id}
                </td>
                <td className="is-end">
                  {isSuperAdmin &&
                  profile.id !== currentUserId &&
                  profile.role !== 'super_admin' &&
                  managed ? (
                    <div className="admin-actions">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="app-button app-button--secondary"
                        onClick={() => onEdit(profile)}
                      >
                        {i18n.t('app.common.edit')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="app-button app-button--danger"
                        onClick={() => onDelete(profile)}
                      >
                        {i18n.t('app.common.delete')}
                      </Button>
                    </div>
                  ) : (
                    <span className="admin-muted">—</span>
                  )}
                </td>
              </tr>
            );
          })}
          {profiles.length === 0 && (
            <tr>
              <td colSpan={8} className="admin-muted">
                {i18n.t('app.admin.accounts.empty')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
