import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  loadAccountRegistrations,
  loadAuditLog,
  loadFailedLogins,
  type AccountRegistration,
  type AdminProfile,
  type AdminTournament,
  type AuditEntry,
  type FailedLogin,
} from '@/data/adminRepository';
import {
  listManagedUserLoginHistory,
  suspendManagedUser,
  unsuspendManagedUser,
  type LoginAccess,
  type ManagedUser,
} from '@/data/adminUsersRepository';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { showToast } from '@/components/ui/toast';
import {
  accessOrigin,
  storedLabel,
  actionLabel,
  describeAudit,
  displayDate,
  displayDateTime,
  roleLabel,
} from '@/features/admin/adminFormat';
import i18n from '@/i18n';

const REASON_LIMIT = 200;

type Loaded = {
  registrations?: AccountRegistration[];
  audit?: AuditEntry[];
  failed?: FailedLogin[];
  accesses?: LoginAccess[];
};

const errorText = (reason: unknown, fallback: string) =>
  reason instanceof Error ? reason.message : fallback;

export function AdminAccountDetail({
  profile,
  managed,
  tournaments,
  isSuperAdmin,
  isSelf,
  refreshToken,
  onClose,
  onEdit,
  onDelete,
  onChanged,
}: {
  profile: AdminProfile;
  managed?: ManagedUser;
  /** Torneos que organiza la cuenta. */
  tournaments: AdminTournament[];
  isSuperAdmin: boolean;
  isSelf: boolean;
  refreshToken: number;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onChanged: () => void;
}) {
  const [loaded, setLoaded] = useState<Loaded>({});
  const [loadError, setLoadError] = useState<string>();
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const reasonId = useId();
  const reasonHelpId = useId();
  const name = profile.nickname || profile.displayName;
  const protectedAccount = profile.role === 'super_admin';
  const canManage = isSuperAdmin && !isSelf && !protectedAccount && Boolean(managed);

  useEffect(() => {
    let active = true;
    const load = <K extends keyof Loaded>(key: K, request: Promise<Loaded[K]>) =>
      request
        .then((value) => {
          if (active) setLoaded((current) => ({ ...current, [key]: value }));
        })
        .catch((reason: unknown) => {
          if (active) setLoadError(errorText(reason, i18n.t('app.admin.detail.loadFailed')));
        });
    void load('registrations', loadAccountRegistrations(profile.id));
    void load('audit', loadAuditLog({ targetId: profile.id, limit: 20 }));
    if (isSuperAdmin) {
      void load('failed', loadFailedLogins(profile.id, 20));
      void load('accesses', listManagedUserLoginHistory(profile.id));
    }
    return () => {
      active = false;
    };
  }, [profile.id, isSuperAdmin, refreshToken]);

  const toggleSuspension = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!managed) return;
    setBusy(true);
    setActionError(undefined);
    const suspend = !profile.suspendedAt;
    try {
      if (suspend) await suspendManagedUser(managed.id, reason.trim());
      else await unsuspendManagedUser(managed.id);
      showToast(
        i18n.t(suspend ? 'app.admin.detail.suspendedToast' : 'app.admin.detail.unsuspendedToast', {
          name,
        }),
      );
      setSuspendOpen(false);
      setReason('');
      onChanged();
    } catch (reason) {
      setActionError(
        errorText(
          reason,
          i18n.t(suspend ? 'app.admin.detail.suspendFailed' : 'app.admin.detail.unsuspendFailed'),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const loading = <p className="admin-muted text-sm">{i18n.t('app.admin.detail.loading')}</p>;

  return (
    <Modal
      title={i18n.t('app.admin.detail.title', { name })}
      onClose={onClose}
      dialogClassName="sm:max-w-3xl admin-detail"
    >
      <header className="admin-detail__head">
        <Avatar name={name} src={profile.avatarUrl} className="admin-account__avatar" />
        <div className="min-w-0">
          <strong>{profile.displayName}</strong>
          {profile.nickname && <small>{profile.nickname}</small>}
        </div>
        <span className="admin-detail__pills">
          <span className="admin-pill is-public">{roleLabel(profile.role)}</span>
          {profile.suspendedAt && (
            <span className="admin-pill is-suspended">
              {i18n.t('app.admin.accounts.suspended')}
            </span>
          )}
        </span>
      </header>

      <dl className="admin-detail__facts">
        <div>
          <dt>{i18n.t('app.admin.accounts.email')}</dt>
          <dd>{isSuperAdmin ? (managed?.email ?? '—') : i18n.t('app.admin.restricted')}</dd>
        </div>
        <div>
          <dt>{i18n.t('app.admin.accounts.registeredAt')}</dt>
          <dd>{displayDate(profile.createdAt)}</dd>
        </div>
        <div>
          <dt>{i18n.t('app.admin.detail.status')}</dt>
          <dd>
            {profile.suspendedAt
              ? i18n.t('app.admin.detail.suspendedSince', {
                  date: displayDate(profile.suspendedAt),
                })
              : i18n.t('app.admin.detail.active')}
          </dd>
        </div>
        <div>
          <dt>{i18n.t('app.admin.accounts.lastAccess')}</dt>
          <dd>
            {!isSuperAdmin
              ? i18n.t('app.admin.restricted')
              : managed?.lastAccess
                ? displayDateTime(managed.lastAccess.accessedAt)
                : i18n.t('app.admin.noRecords')}
          </dd>
        </div>
      </dl>

      {canManage && (
        <div className="admin-detail__actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="app-button app-button--secondary"
            onClick={onEdit}
          >
            {i18n.t('app.common.edit')}
          </Button>
          {profile.suspendedAt ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="app-button app-button--secondary"
              disabled={busy}
              onClick={() => void toggleSuspension()}
            >
              {busy
                ? i18n.t('app.admin.detail.unsuspending')
                : i18n.t('app.admin.detail.unsuspend')}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="app-button app-button--secondary"
              aria-expanded={suspendOpen}
              onClick={() => setSuspendOpen((open) => !open)}
            >
              {i18n.t('app.admin.detail.suspend')}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="app-button app-button--danger"
            onClick={onDelete}
          >
            {i18n.t('app.common.delete')}
          </Button>
        </div>
      )}
      {isSuperAdmin && protectedAccount && !isSelf && (
        <p className="admin-detail__note">{i18n.t('app.admin.detail.protected')}</p>
      )}
      {suspendOpen && !profile.suspendedAt && (
        <form className="admin-detail__suspend" noValidate onSubmit={toggleSuspension}>
          <label htmlFor={reasonId}>{i18n.t('app.admin.detail.suspendReason')}</label>
          <textarea
            id={reasonId}
            className="app-field"
            rows={2}
            maxLength={REASON_LIMIT}
            value={reason}
            aria-describedby={reasonHelpId}
            onChange={(event) => setReason(event.target.value)}
          />
          <p id={reasonHelpId} className="admin-muted text-xs">
            {i18n.t('app.admin.detail.suspendHelp')} ({reason.length}/{REASON_LIMIT})
          </p>
          <div className="admin-actions">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="app-button app-button--danger"
              disabled={busy}
            >
              {busy
                ? i18n.t('app.admin.detail.suspending')
                : i18n.t('app.admin.detail.confirmSuspend')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="app-button app-button--secondary"
              onClick={() => setSuspendOpen(false)}
            >
              {i18n.t('app.common.cancel')}
            </Button>
          </div>
        </form>
      )}
      {actionError && (
        <p role="alert" className="app-inline-error mt-3">
          {actionError}
        </p>
      )}
      {loadError && <p className="app-inline-error mt-3">{loadError}</p>}

      <section className="admin-detail__section">
        <h3>
          {i18n.t('app.admin.detail.tournaments')}
          <span className="admin-sections__count">{tournaments.length}</span>
        </h3>
        {tournaments.length === 0 ? (
          <p className="admin-muted text-sm">{i18n.t('app.admin.detail.noTournaments')}</p>
        ) : (
          <ul className="admin-detail__list">
            {tournaments.map((tournament) => (
              <li key={tournament.id}>
                {isSuperAdmin ? (
                  <Link to={`/tournaments/${tournament.id}`}>{tournament.name}</Link>
                ) : (
                  <span>{tournament.name}</span>
                )}
                <span className="admin-muted">
                  {i18n.t('app.admin.home.playersCount', { count: tournament.playerCount })}
                </span>
                <span className="admin-status">
                  <Badge>{tournament.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-detail__section">
        <h3>
          {i18n.t('app.admin.detail.registrations')}
          {loaded.registrations && (
            <span className="admin-sections__count">{loaded.registrations.length}</span>
          )}
        </h3>
        {!loaded.registrations ? (
          loading
        ) : loaded.registrations.length === 0 ? (
          <p className="admin-muted text-sm">{i18n.t('app.admin.detail.noRegistrations')}</p>
        ) : (
          <ul className="admin-detail__list">
            {loaded.registrations.map((registration) => (
              <li key={registration.playerId}>
                <span>{registration.tournamentName}</span>
                <span className="admin-muted">
                  {registration.name}
                  {!registration.active && ` · ${i18n.t('app.admin.detail.withdrawn')}`}
                </span>
                {registration.tournamentStatus && (
                  <span className="admin-status">
                    <Badge>{registration.tournamentStatus}</Badge>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {isSuperAdmin && (
        <section className="admin-detail__section">
          <h3>{i18n.t('app.admin.detail.accessHistory')}</h3>
          {!loaded.accesses ? (
            loading
          ) : loaded.accesses.length === 0 ? (
            <p className="admin-muted text-sm">{i18n.t('app.admin.profile.noHistory')}</p>
          ) : (
            <ul className="admin-detail__list">
              {loaded.accesses.slice(0, 8).map((access) => (
                <li key={`${access.accessedAt}-${access.maskedIp}`}>
                  <span>{displayDateTime(access.accessedAt)}</span>
                  <span className="admin-muted">
                    {accessOrigin(access)} · {storedLabel(access.deviceType)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isSuperAdmin && (
        <section className="admin-detail__section">
          <h3>
            {i18n.t('app.admin.detail.failedLogins')}
            {loaded.failed && <span className="admin-sections__count">{loaded.failed.length}</span>}
          </h3>
          {!loaded.failed ? (
            loading
          ) : loaded.failed.length === 0 ? (
            <p className="admin-muted text-sm">{i18n.t('app.admin.detail.noFailedLogins')}</p>
          ) : (
            <ul className="admin-detail__list">
              {loaded.failed.slice(0, 8).map((attempt) => (
                <li key={attempt.attemptedAt}>
                  <span>{displayDateTime(attempt.attemptedAt)}</span>
                  <span className="admin-muted">
                    {storedLabel(attempt.browser)} / {storedLabel(attempt.operatingSystem)} ·{' '}
                    {attempt.ipMasked ? storedLabel(attempt.ipMasked) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="admin-detail__section">
        <h3>{i18n.t('app.admin.detail.activity')}</h3>
        {!loaded.audit ? (
          loading
        ) : loaded.audit.length === 0 ? (
          <p className="admin-muted text-sm">{i18n.t('app.admin.detail.noActivity')}</p>
        ) : (
          <ul className="admin-detail__list">
            {loaded.audit.map((entry) => (
              <li key={entry.id}>
                <span>{actionLabel(entry.action)}</span>
                <span className="admin-muted">
                  {[entry.actorLabel, displayDateTime(entry.createdAt), describeAudit(entry)]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Modal>
  );
}
