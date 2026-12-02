import { useEffect, useState } from 'react';
import { FilterSelect } from '@/components/ui/FilterControls';
import type { AuditAction, AuditEntry } from '@/data/adminRepository';
import { loadAuditLog } from '@/data/adminRepository';
import { actionLabel, describeAudit, displayDateTime } from '@/features/admin/adminFormat';
import {
  nextSort,
  paginate,
  parseSort,
  sortParam,
  sortRows,
  type SortState,
} from '@/features/admin/adminStats';
import { AdminPagination, SortHeader } from '@/features/admin/components/AdminTable';
import { AdminToolbar } from '@/features/admin/components/AdminToolbar';
import i18n from '@/i18n';

const ACTIONS: AuditAction[] = [
  'account.created',
  'account.role_chosen',
  'account.updated',
  'account.role_changed',
  'account.suspended',
  'account.unsuspended',
  'account.deleted',
  'account.closed',
  'tournament.created',
  'tournament.finished',
  'tournament.deleted',
];
type ActionFilter = 'all' | AuditAction;
type SortKey = 'fecha' | 'responsable' | 'accion' | 'objetivo';
const SORT_KEYS: SortKey[] = ['fecha', 'responsable', 'accion', 'objetivo'];
const DEFAULT_SORT: SortState<SortKey> = { key: 'fecha', direction: 'desc' };

export function AdminActivity({
  refreshToken,
  knownAccounts,
  search,
  action,
  sortValue,
  page,
  onChange,
  onOpenAccount,
}: {
  refreshToken: number;
  /** Cuentas que siguen existiendo: solo esas se pueden abrir desde el registro. */
  knownAccounts: Set<string>;
  search: string;
  action: string;
  sortValue: string;
  page: number;
  onChange: (changes: Record<string, string | number | null>) => void;
  onOpenAccount: (id: string) => void;
}) {
  const [entries, setEntries] = useState<AuditEntry[]>();
  const [error, setError] = useState<string>();

  const actionFilter: ActionFilter = ACTIONS.includes(action as AuditAction)
    ? (action as AuditAction)
    : 'all';

  useEffect(() => {
    let active = true;
    loadAuditLog(actionFilter === 'all' ? {} : { action: actionFilter })
      .then((data) => {
        if (!active) return;
        setEntries(data);
        setError(undefined);
      })
      .catch(() => {
        if (active) setError(i18n.t('app.admin.activity.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [refreshToken, actionFilter]);
  const sort = parseSort<SortKey>(sortValue, SORT_KEYS, DEFAULT_SORT);
  const searched = (entries ?? []).filter((entry) =>
    `${entry.actorLabel} ${entry.targetLabel} ${actionLabel(entry.action)} ${describeAudit(entry)}`
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  const filtered = searched.filter(
    (entry) => actionFilter === 'all' || entry.action === actionFilter,
  );
  const sorted = sortRows(filtered, sort, (entry, key) =>
    key === 'fecha'
      ? entry.createdAt
      : key === 'responsable'
        ? entry.actorLabel
        : key === 'accion'
          ? actionLabel(entry.action)
          : entry.targetLabel,
  );
  const current = paginate(sorted, page);
  const onSort = (key: SortKey) => {
    onChange({ orden: sortParam(nextSort(sort, key, ['fecha']), DEFAULT_SORT), pagina: null });
  };

  return (
    <section className="app-panel admin-panel">
      <AdminToolbar
        search={search}
        onSearch={(value) => onChange({ q: value, pagina: null })}
        searchLabel={i18n.t('app.admin.activity.search')}
        total={
          entries
            ? filtered.length === entries.length
              ? i18n.t('app.admin.total', { count: entries.length })
              : i18n.t('app.admin.shownOfTotal', { shown: filtered.length, total: entries.length })
            : undefined
        }
        actions={
          <FilterSelect<ActionFilter>
            label={i18n.t('app.admin.activity.filter')}
            value={actionFilter}
            onChange={(value) => onChange({ accion: value === 'all' ? null : value, pagina: null })}
            options={[
              {
                value: 'all',
                label: i18n.t('app.admin.activity.all'),
                count: searched.length,
              },
              ...ACTIONS.map((item) => ({
                value: item,
                label: actionLabel(item),
                count: searched.filter((entry) => entry.action === item).length,
              })),
            ]}
          />
        }
      />
      {error && <p className="app-inline-error m-5">{error}</p>}
      {!entries && !error && <p className="admin-empty">{i18n.t('app.admin.detail.loading')}</p>}
      {entries && (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table min-w-[820px]">
              <thead>
                <tr>
                  <SortHeader
                    label={i18n.t('app.admin.activity.date')}
                    sortKey="fecha"
                    sort={sort}
                    onSort={onSort}
                  />
                  <SortHeader
                    label={i18n.t('app.admin.activity.actor')}
                    sortKey="responsable"
                    sort={sort}
                    onSort={onSort}
                  />
                  <SortHeader
                    label={i18n.t('app.admin.activity.action')}
                    sortKey="accion"
                    sort={sort}
                    onSort={onSort}
                  />
                  <SortHeader
                    label={i18n.t('app.admin.activity.target')}
                    sortKey="objetivo"
                    sort={sort}
                    onSort={onSort}
                  />
                  <th scope="col">{i18n.t('app.admin.activity.details')}</th>
                </tr>
              </thead>
              <tbody>
                {current.rows.map((entry) => (
                  <tr key={entry.id}>
                    <td className="admin-muted whitespace-nowrap">
                      {displayDateTime(entry.createdAt)}
                    </td>
                    <td>
                      {entry.actorId && knownAccounts.has(entry.actorId) ? (
                        <button
                          type="button"
                          className="admin-link"
                          onClick={() => onOpenAccount(entry.actorId!)}
                        >
                          {entry.actorLabel}
                        </button>
                      ) : (
                        entry.actorLabel || (
                          <span className="admin-muted">
                            {entry.details.automatic === true
                              ? i18n.t('app.admin.activity.system')
                              : i18n.t('app.admin.activity.removedActor')}
                          </span>
                        )
                      )}
                    </td>
                    <td>
                      <span
                        className={`admin-pill${entry.action.endsWith('deleted') || entry.action === 'account.closed' || entry.action === 'account.suspended' ? ' is-danger' : ''}`}
                      >
                        {actionLabel(entry.action)}
                      </span>
                    </td>
                    <td>
                      {entry.targetType === 'account' &&
                      entry.targetId &&
                      knownAccounts.has(entry.targetId) ? (
                        <button
                          type="button"
                          className="admin-link"
                          onClick={() => onOpenAccount(entry.targetId!)}
                        >
                          {entry.targetLabel}
                        </button>
                      ) : (
                        entry.targetLabel
                      )}
                    </td>
                    <td className="admin-muted">{describeAudit(entry) || '—'}</td>
                  </tr>
                ))}
                {current.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="admin-muted">
                      {i18n.t('app.admin.activity.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <AdminPagination
            {...current}
            total={sorted.length}
            onPage={(next) => onChange({ pagina: next > 1 ? next : null })}
          />
        </>
      )}
    </section>
  );
}
