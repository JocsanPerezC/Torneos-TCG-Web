import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { FilterSelect } from '@/components/ui/FilterControls';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '@/state/AuthContext';
import { insertPlayers, persistPlayer, removeRemotePlayer } from '@/data/tournamentRepository';
import type { Player, Tournament } from '@/domain/types';
import { uid } from '@/domain/types';
import {
  adminCache,
  refreshAdminTournaments,
  subscribeAdminTournaments,
} from '@/features/admin/adminCache';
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
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { showToast } from '@/components/ui/toast';
import i18n from '@/i18n';
import { field, panel, primary } from '@/components/ui/classes';

type SortKey = 'nombre' | 'torneo';
const SORT_KEYS: SortKey[] = ['nombre', 'torneo'];
// Por torneo: los jugadores de un mismo torneo quedan juntos, en su orden de inscripción.
const DEFAULT_SORT: SortState<SortKey> = { key: 'torneo', direction: 'asc' };
type Row = { tournament: Tournament; player: Player };

const errorText = (reason: unknown, fallback: string) =>
  reason instanceof Error ? reason.message : fallback;

const remoteMutations = {
  insert: insertPlayers,
  persist: persistPlayer,
  remove: removeRemotePlayer,
};
// Vista previa (muestrario): las acciones responden sin tocar Supabase.
const previewMutations = {
  insert: (async () => undefined) as unknown as typeof insertPlayers,
  persist: (async () => undefined) as unknown as typeof persistPlayer,
  remove: (async () => undefined) as unknown as typeof removeRemotePlayer,
};

/** Alta de un jugador manual: torneo y nombre, con el motivo de cada error junto a su campo. */
function CreatePlayerModal({
  tournaments,
  initialTournamentId,
  insert,
  onClose,
  onCreated,
}: {
  tournaments: Tournament[];
  initialTournamentId: string;
  insert: typeof insertPlayers;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [tournamentId, setTournamentId] = useState(initialTournamentId);
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<{ tournament?: string; name?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const tournamentRef = useRef<HTMLSelectElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const ids = { tournament: useId(), name: useId(), tournamentError: useId(), nameError: useId() };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const tournament = tournaments.find((item) => item.id === tournamentId);
    const trimmed = name.trim();
    const next = {
      tournament: tournament ? undefined : i18n.t('app.admin.players.tournamentRequired'),
      name: trimmed ? undefined : i18n.t('app.admin.players.nameRequired'),
    };
    setErrors(next);
    if (next.tournament) return tournamentRef.current?.focus();
    if (next.name || !tournament) return nameRef.current?.focus();
    setBusy(true);
    try {
      await insert(tournament.id, [
        { id: uid(), name: trimmed, active: true, tieBreaker: tournament.players.length + 1 },
      ]);
      await onCreated();
      showToast(i18n.t('app.admin.players.created', { name: trimmed }));
      onClose();
    } catch (reason) {
      setErrors({ form: errorText(reason, i18n.t('app.admin.players.createFailed')) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={i18n.t('app.admin.players.create')}
      description={i18n.t('app.admin.players.createDescription')}
      onClose={onClose}
    >
      <form className="grid gap-4" noValidate onSubmit={(event) => void submit(event)}>
        <div>
          <label htmlFor={ids.tournament} className="text-sm font-semibold">
            {i18n.t('app.admin.tournaments.tournament')}
          </label>
          <select
            ref={tournamentRef}
            id={ids.tournament}
            className={field}
            value={tournamentId}
            aria-invalid={Boolean(errors.tournament)}
            aria-describedby={errors.tournament ? ids.tournamentError : undefined}
            onChange={(event) => setTournamentId(event.target.value)}
          >
            <option value="">{i18n.t('app.admin.players.selectTournament')}</option>
            {tournaments.map((tournament) => (
              <option key={tournament.id} value={tournament.id}>
                {tournament.name}
              </option>
            ))}
          </select>
          {errors.tournament && (
            <p id={ids.tournamentError} className="app-field-error">
              {errors.tournament}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={ids.name} className="text-sm font-semibold">
            {i18n.t('app.admin.players.playerName')}
          </label>
          <input
            ref={nameRef}
            id={ids.name}
            className={field}
            value={name}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? ids.nameError : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          {errors.name && (
            <p id={ids.nameError} className="app-field-error">
              {errors.name}
            </p>
          )}
        </div>
        {errors.form && (
          <p role="alert" className="app-inline-error">
            {errors.form}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            className="app-button app-button--secondary"
            onClick={onClose}
          >
            {i18n.t('app.common.cancel')}
          </Button>
          <Button type="submit" disabled={busy} className={primary}>
            {i18n.t('app.admin.players.create')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function SuperAdminPlayerManagement({
  search,
  tournamentFilter,
  sortValue,
  page,
  onChange,
  preview,
}: {
  search: string;
  tournamentFilter: string;
  sortValue: string;
  page: number;
  onChange: (changes: Record<string, string | number | null>) => void;
  /** Torneos fijos para el muestrario: no se cargan ni se modifican en Supabase. */
  preview?: Tournament[];
}) {
  const { isSuperAdmin } = useAuth();
  const mutations = preview ? previewMutations : remoteMutations;
  const [tournaments, setTournaments] = useState<Tournament[] | undefined>(
    preview ?? adminCache.tournaments,
  );
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; error?: string }>();
  const editErrorId = useId();
  const linkedHelpId = useId();
  const editInput = useRef<HTMLInputElement>(null);
  // Al empezar a editar una fila, el foco va a su campo.
  useEffect(() => {
    if (editing?.id) editInput.current?.focus();
  }, [editing?.id]);

  const load = async () => {
    try {
      setTournaments(await refreshAdminTournaments());
      setError(undefined);
    } catch (reason) {
      setError(errorText(reason, i18n.t('app.admin.players.loadFailed')));
    }
  };
  // En vista previa no se carga ni se recarga nada.
  const reload = preview ? async () => undefined : load;
  useEffect(() => {
    if (preview) return;
    // oxlint-disable-next-line react/set-state-in-effect -- carga asíncrona: el estado cambia al llegar la respuesta.
    void load();
    return subscribeAdminTournaments(setTournaments);
  }, [preview]);
  const closeCreate = useCallback(() => setCreating(false), []);

  const rows: Row[] = (tournaments ?? []).flatMap((tournament) =>
    tournament.players.filter((player) => player.active).map((player) => ({ tournament, player })),
  );
  const searched = rows.filter(({ player, tournament }) =>
    `${player.name} ${tournament.name}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const tournamentId = tournaments?.some((tournament) => tournament.id === tournamentFilter)
    ? tournamentFilter
    : '';
  const filtered = searched.filter(
    ({ tournament }) => !tournamentId || tournament.id === tournamentId,
  );
  const sort = parseSort(sortValue, SORT_KEYS, DEFAULT_SORT);
  const sorted = sortRows(filtered, sort, ({ player, tournament }, key) =>
    key === 'nombre' ? player.name : tournament.name,
  );
  const current = paginate(sorted, page);
  const tournamentsWithPlayers = (tournaments ?? [])
    .map((tournament) => ({
      tournament,
      count: searched.filter((row) => row.tournament.id === tournament.id).length,
    }))
    .filter((item) => item.count > 0 || item.tournament.id === tournamentId)
    .sort((a, b) => a.tournament.name.localeCompare(b.tournament.name));

  const save = async (event: FormEvent, player: Player) => {
    event.preventDefault();
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) {
      setEditing({ ...editing, error: i18n.t('app.admin.players.nameRequired') });
      return;
    }
    setBusy(true);
    try {
      await mutations.persist({ ...player, name });
      await reload();
      setEditing(undefined);
      showToast(i18n.t('app.admin.players.updated'));
    } catch (reason) {
      setEditing({
        ...editing,
        error: errorText(reason, i18n.t('app.admin.players.updateFailed')),
      });
    } finally {
      setBusy(false);
    }
  };
  const remove = async (player: Player) => {
    if (!window.confirm(i18n.t('app.admin.players.deleteConfirm', { name: player.name }))) return;
    setBusy(true);
    try {
      await mutations.remove(player.id);
      await reload();
      showToast(i18n.t('app.admin.players.deleted'));
    } catch (reason) {
      setError(errorText(reason, i18n.t('app.admin.players.deleteFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${panel} admin-panel`}>
      {!isSuperAdmin && (
        <p className="admin-players__note">{i18n.t('app.admin.players.description')}</p>
      )}
      <AdminToolbar
        search={search}
        onSearch={(value) => onChange({ q: value, pagina: null })}
        searchLabel={i18n.t('app.admin.players.search')}
        total={
          filtered.length === rows.length
            ? i18n.t('app.admin.total', { count: rows.length })
            : i18n.t('app.admin.shownOfTotal', { shown: filtered.length, total: rows.length })
        }
        actions={
          <>
            <FilterSelect<string>
              label={i18n.t('app.admin.players.filterTournament')}
              value={tournamentId}
              onChange={(value) => onChange({ torneo: value || null, pagina: null })}
              options={[
                {
                  value: '',
                  label: i18n.t('app.admin.players.allTournaments'),
                  count: searched.length,
                },
                ...tournamentsWithPlayers.map(({ tournament, count }) => ({
                  value: tournament.id,
                  label: tournament.name,
                  count,
                })),
              ]}
            />
            {isSuperAdmin && (
              <Button
                type="button"
                className={primary}
                disabled={!tournaments?.length}
                onClick={() => setCreating(true)}
              >
                <Plus size={16} aria-hidden="true" />
                {i18n.t('app.admin.players.create')}
              </Button>
            )}
          </>
        }
      />
      {error && <p className="app-inline-error m-5">{error}</p>}
      {!tournaments && !error && (
        <p className="admin-empty">{i18n.t('app.admin.detail.loading')}</p>
      )}
      {tournaments && (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table min-w-[640px]">
              <thead>
                <tr>
                  <SortHeader
                    label={i18n.t('app.common.name')}
                    sortKey="nombre"
                    sort={sort}
                    onSort={(key) =>
                      onChange({
                        orden: sortParam(nextSort(sort, key, []), DEFAULT_SORT),
                        pagina: null,
                      })
                    }
                  />
                  <SortHeader
                    label={i18n.t('app.admin.tournaments.tournament')}
                    sortKey="torneo"
                    sort={sort}
                    onSort={(key) =>
                      onChange({
                        orden: sortParam(nextSort(sort, key, []), DEFAULT_SORT),
                        pagina: null,
                      })
                    }
                  />
                  {isSuperAdmin && (
                    <th scope="col" className="is-end">
                      {i18n.t('app.common.actions')}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {current.rows.map(({ tournament, player }) => {
                  const isEditing = editing?.id === player.id;
                  const linked = Boolean(player.profileId);
                  return (
                    <tr key={player.id}>
                      <td>
                        {isEditing ? (
                          <form
                            id={`player-${player.id}`}
                            noValidate
                            onSubmit={(event) => void save(event, player)}
                          >
                            <input
                              ref={editInput}
                              className={`${field} admin-players__input`}
                              value={editing.name}
                              aria-label={i18n.t('app.admin.players.editName', {
                                name: player.name,
                              })}
                              aria-invalid={Boolean(editing.error)}
                              aria-describedby={editing.error ? editErrorId : undefined}
                              onChange={(event) =>
                                setEditing({ id: player.id, name: event.target.value })
                              }
                              onKeyDown={(event) => {
                                if (event.key === 'Escape') setEditing(undefined);
                              }}
                            />
                            {editing.error && (
                              <p id={editErrorId} className="app-field-error">
                                {editing.error}
                              </p>
                            )}
                          </form>
                        ) : (
                          <span className="admin-account">
                            <Avatar
                              name={player.name}
                              src={player.avatarUrl}
                              className="admin-account__avatar"
                            />
                            <span>
                              <strong>{player.name}</strong>
                              {linked && <small>{i18n.t('app.admin.players.linked')}</small>}
                            </span>
                          </span>
                        )}
                      </td>
                      <td>
                        {isSuperAdmin ? (
                          <Link className="admin-link" to={`/tournaments/${tournament.id}`}>
                            {tournament.name}
                          </Link>
                        ) : (
                          tournament.name
                        )}
                      </td>
                      {isSuperAdmin && (
                        <td className="is-end">
                          <div className="admin-actions">
                            {isEditing ? (
                              <>
                                <Button
                                  type="submit"
                                  form={`player-${player.id}`}
                                  size="sm"
                                  disabled={busy}
                                  className={primary}
                                >
                                  {i18n.t('app.common.save')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="app-button app-button--secondary"
                                  onClick={() => setEditing(undefined)}
                                >
                                  {i18n.t('app.common.cancel')}
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="app-button app-button--secondary"
                                  disabled={busy || linked}
                                  title={
                                    linked ? i18n.t('app.admin.players.linkedHelp') : undefined
                                  }
                                  aria-describedby={linked ? linkedHelpId : undefined}
                                  onClick={() => setEditing({ id: player.id, name: player.name })}
                                >
                                  {i18n.t('app.common.edit')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="app-button app-button--danger"
                                  disabled={busy}
                                  onClick={() => void remove(player)}
                                >
                                  {i18n.t('app.common.delete')}
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {current.rows.length === 0 && (
                  <tr>
                    <td colSpan={isSuperAdmin ? 3 : 2} className="admin-muted">
                      {i18n.t('app.admin.players.empty')}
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
          <span id={linkedHelpId} className="sr-only">
            {i18n.t('app.admin.players.linkedHelp')}
          </span>
        </>
      )}
      {creating && tournaments && (
        <CreatePlayerModal
          tournaments={[...tournaments].sort((a, b) => a.name.localeCompare(b.name))}
          initialTournamentId={tournamentId}
          insert={mutations.insert}
          onClose={closeCreate}
          onCreated={reload}
        />
      )}
    </section>
  );
}
