import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { makePairings } from '@/domain/pairing';
import { standings } from '@/domain/scoring';
import { normalizeName, uid, type Pod, type Tournament } from '@/domain/types';
import { manualParticipantNameConflicts } from '@/domain/participantNameConflicts';
import { maxTournamentsPerOrganizer, tournamentLimitMessage } from '@/domain/tournamentLimits';
import { supabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from '@/state/AuthContext';
import i18n from '@/i18n';
import {
  deleteRemoteRound,
  deleteRemoteTournament,
  insertPlayers,
  insertRound,
  insertTournament,
  loadAllTournaments,
  loadOwnerTournaments,
  persistPlayer,
  persistPod,
  persistRound,
  persistRoundMembers,
  persistTournament,
  persistTournamentSnapshot,
  removeRemotePlayer,
} from '@/data/tournamentRepository';
import { enabledWinMethods } from '@/domain/winMethods';
import { pendingPods, podSaveError, preparePodForSave } from '@/domain/podSave';
import { reopenRoundError } from '@/domain/roundReopen';
import { cleanRuleTags } from '@/domain/tournamentRules';

type CreateInput = Pick<
  Tournament,
  | 'name'
  | 'format'
  | 'plannedRounds'
  | 'isPublic'
  | 'tracksKills'
  | 'tracksFirstBlood'
  | 'tracksWinMethod'
  | 'winMethods'
  | 'maxBracket'
  | 'ruleTags'
> &
  Partial<Pick<Tournament, 'maxPlayers' | 'maxTables'>> & {
    /** Nombres de jugadores manuales que se inscriben al crearlo (p. ej. al repetir un torneo). */
    players?: string[];
  };
export type TournamentStore = Store;
export type PodSaveState = 'saving' | 'failed';
type Store = {
  tournaments: Tournament[];
  ready: boolean;
  remoteError?: string;
  refreshTournaments(): Promise<void>;
  createTournament(input: CreateInput): Promise<Tournament>;
  updateTournament(id: string, patch: Partial<Tournament>): void;
  /** Resuelve `true` solo si el torneo se borró (en Supabase, cuando la base lo confirma). */
  removeTournament(id: string): Promise<boolean>;
  addPlayers(
    id: string,
    names: string[],
  ): { added: number; addedIds: string[]; duplicate?: string; error?: string };
  renamePlayer(id: string, playerId: string, name: string): string | undefined;
  togglePlayer(id: string, playerId: string): void;
  removePlayer(id: string, playerId: string): string | undefined;
  generateRound(id: string): Promise<string | undefined>;
  startRound(id: string, roundId: string): string | undefined;
  setRoundStatus(id: string, roundId: string, status: 'borrador' | 'activa'): void;
  completeRound(id: string, roundId: string): string | undefined;
  movePlayer(
    id: string,
    roundId: string,
    playerId: string,
    targetPodId: string,
  ): string | undefined;
  /** Devuelve el mensaje del aviso: el error de validación o "Resultado guardado". */
  savePod(id: string, roundId: string, podId: string, pod: Pod): string | undefined;
  /**
   * Estado del envío de una mesa a Supabase: `saving` mientras se guarda, `failed` si no se
   * pudo. Sin definir: guardada (o modo demo, que guarda al instante).
   */
  podSaveState(podId: string): PodSaveState | undefined;
  /** Vuelve a abrir la última ronda terminada para corregir resultados. */
  reopenRound(id: string, roundId: string): string | undefined;
  deleteLastRound(id: string): string | undefined;
  standingsFor(id: string): ReturnType<typeof standings>;
};
const Context = createContext<Store | null>(null);
/** Expuesto para providers de prueba y del muestrario; la app usa TournamentProvider. */
export const TournamentContext = Context;
const storageKey = 'torneos-tcg.tournaments.v1';
const copy = <T,>(item: T): T => structuredClone(item);
const findRound = (tournaments: Tournament[], id: string, roundId: string) =>
  tournaments.find((item) => item.id === id)?.rounds.find((r) => r.id === roundId);
/** Si se puede pasar a un jugador a otra mesa de una ronda en borrador (mesas de 3 a 5). */
function moveCheck(
  round: Tournament['rounds'][number] | undefined,
  playerId: string,
  targetPodId: string,
): { allowed: boolean; error?: string } {
  const source = round?.pods.find((pod) => pod.playerIds.includes(playerId));
  const target = round?.pods.find((pod) => pod.id === targetPodId);
  // Soltarlo en su propia mesa o fuera de un borrador no cambia nada y no es un error.
  if (!round || round.status !== 'borrador' || !source || !target || source === target)
    return { allowed: false };
  if (source.playerIds.length <= 3)
    return { allowed: false, error: 'Cada mesa debe conservar al menos tres jugadores.' };
  if (target.playerIds.length >= 5)
    return { allowed: false, error: 'Una mesa admite como máximo cinco jugadores.' };
  return { allowed: true };
}
const samplePlayers = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Felipe', 'Gabriela', 'Hugo'].map(
  (name, index) => ({ id: uid(), name, active: true, tieBreaker: index + 1 }),
);
function localInitial(): Tournament[] {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored)
      return JSON.parse(stored).map((tournament: Tournament) => ({
        ...tournament,
        information: tournament.information ?? '',
        maxPlayers: tournament.maxPlayers ?? 32,
        maxTables: tournament.maxTables ?? 8,
        tracksKills: tournament.tracksKills ?? true,
        tracksFirstBlood: tournament.tracksFirstBlood ?? false,
      }));
  } catch {}
  return [
    {
      id: 'demo',
      ownerId: 'local-organizer',
      name: 'Liga',
      format: 'Commander',
      information: '',
      plannedRounds: 3,
      status: 'activo',
      isPublic: false,
      publicSlug: 'torneos-tcg-demo',
      maxPlayers: 32,
      maxTables: 8,
      tracksKills: true,
      tracksFirstBlood: false,
      players: samplePlayers,
      rounds: [],
      createdAt: new Date().toISOString(),
    },
  ];
}

export function TournamentProvider({ children }: { children: ReactNode }) {
  const { user, isSuperAdmin } = useAuth();
  const remote = Boolean(supabaseConfigured);
  const [tournaments, setTournaments] = useState<Tournament[]>(remote ? [] : localInitial);
  // Con Supabase, los torneos nuevos son de la cuenta abierta.
  const ownerId = supabaseConfigured ? user?.id : undefined;
  const [ready, setReady] = useState(!remote);
  const [remoteError, setRemoteError] = useState<string>();
  const writeQueue = useRef(Promise.resolve());
  const pendingWrites = useRef(0);
  const [podStatus, setPodStatus] = useState<Record<string, PodSaveState>>({});
  // Mesas cuyo último envío falló: al reintentarlas con éxito se quita el aviso de error.
  const failedPods = useRef(new Set<string>());
  const refresh = async (userId?: string, includeAll = false, showLoading = true) => {
    if (!supabaseConfigured || !userId) {
      setTournaments([]);
      setReady(true);
      return;
    }
    try {
      if (showLoading) setReady(false);
      setTournaments(await (includeAll ? loadAllTournaments() : loadOwnerTournaments(userId)));
      setRemoteError(undefined);
    } catch (error) {
      setRemoteError(error instanceof Error ? error.message : 'No se pudieron cargar los torneos.');
    } finally {
      if (showLoading) setReady(true);
    }
  };
  // Modo demo (sin Supabase): cada cambio se guarda en el navegador para sobrevivir a recargas.
  useEffect(() => {
    if (supabaseConfigured) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(tournaments));
    } catch {
      // Sin almacenamiento disponible, el demo vive solo mientras la pestaña siga abierta.
    }
  }, [tournaments]);
  // Con Supabase: se recargan los torneos cuando cambia la cuenta o su rol.
  useEffect(() => {
    if (!supabaseConfigured) return;
    // oxlint-disable-next-line react/set-state-in-effect -- carga asíncrona: el estado cambia al llegar la respuesta.
    void refresh(user?.id, isSuperAdmin);
  }, [user?.id, isSuperAdmin]);
  const run = (work: () => Promise<void>) => {
    if (!supabaseConfigured) return;
    pendingWrites.current++;
    writeQueue.current = writeQueue.current
      .then(work)
      .catch((error) => setRemoteError(errorMessage(error, 'No se pudo guardar el cambio.')))
      .finally(() => {
        pendingWrites.current--;
      });
  };
  const mutate = (
    id: string,
    change: (t: Tournament) => void,
    remoteWork?: (t: Tournament) => Promise<void>,
  ) =>
    setTournaments((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        const next = copy(item);
        change(next);
        run(() => (remoteWork ? remoteWork(next) : persistTournamentSnapshot(next)));
        return next;
      }),
    );
  // Las respuestas (errores, jugadores agregados) se deciden con el estado actual y no dentro de
  // `setTournaments`: React puede aplicar esa función más tarde y la respuesta llegaría vacía.
  const value = useMemo<Store>(
    () => ({
      tournaments,
      ready,
      remoteError,
      async refreshTournaments() {
        await refresh(ownerId, isSuperAdmin, false);
      },
      async createTournament(input) {
        const tournamentOwnerId = ownerId ?? 'local-organizer';
        if (
          tournaments.filter((item) => item.ownerId === tournamentOwnerId).length >=
          maxTournamentsPerOrganizer
        )
          throw new Error(tournamentLimitMessage);
        const t: Tournament = {
          id: uid(),
          ownerId: tournamentOwnerId,
          name: input.name.trim(),
          format: input.format.trim() || 'Commander',
          information: '',
          plannedRounds: input.plannedRounds,
          isPublic: true,
          maxPlayers: input.maxPlayers ?? 32,
          maxTables: input.maxTables ?? 8,
          tracksKills: input.tracksKills ?? true,
          tracksFirstBlood: input.tracksFirstBlood ?? false,
          // Solo se guarda encendida: apagada coincide con el default de la base y así crear
          // torneos no depende de que la migración de forma de victoria esté aplicada.
          ...(input.tracksWinMethod
            ? { tracksWinMethod: true, winMethods: enabledWinMethods(input.winMethods) }
            : {}),
          // Lo mismo con el bracket y las etiquetas: solo si se eligieron.
          ...(input.maxBracket ? { maxBracket: input.maxBracket } : {}),
          ...(input.ruleTags?.length ? { ruleTags: cleanRuleTags(input.ruleTags) } : {}),
          status: 'activo',
          publicSlug: uid().replaceAll('-', ''),
          players: [],
          rounds: [],
          createdAt: new Date().toISOString(),
        };
        t.players = (input.players ?? []).slice(0, t.maxPlayers).map((name, index) => ({
          id: uid(),
          name,
          active: true,
          tieBreaker: index + 1,
        }));
        if (supabaseConfigured) {
          await insertTournament(t);
          // Si los jugadores fallan, el torneo ya existe: se conserva sin ellos y se avisa.
          try {
            await insertPlayers(t.id, t.players);
          } catch (error) {
            t.players = [];
            setRemoteError(errorMessage(error, 'No se pudieron inscribir los jugadores.'));
          }
        }
        setTournaments((items) => [...items, t]);
        return t;
      },
      updateTournament(id, patch) {
        mutate(id, (t) => Object.assign(t, patch), persistTournament);
      },
      removeTournament(id) {
        if (!supabaseConfigured) {
          setTournaments((items) => items.filter((t) => t.id !== id));
          return Promise.resolve(true);
        }
        return new Promise<boolean>((resolve) =>
          run(async () => {
            try {
              await deleteRemoteTournament(id);
            } catch (error) {
              resolve(false);
              // `run` muestra el motivo real del error.
              throw error;
            }
            setTournaments((items) => items.filter((t) => t.id !== id));
            resolve(true);
          }),
        );
      },
      addPlayers(id, names) {
        let duplicate: string | undefined;
        let error: string | undefined;
        const created: Tournament['players'] = [];
        const current = tournaments.find((t) => t.id === id);
        if (!current) return { added: 0, addedIds: [] };
        // Se decide con el estado actual: lo que se devuelve es lo que se agrega.
        const known = new Set(current.players.map((p) => normalizeName(p.name)));
        for (const raw of names) {
          const name = raw.trim();
          if (!name) continue;
          if (known.has(normalizeName(name))) {
            duplicate ??= name;
            continue;
          }
          if (current.players.length + created.length >= current.maxPlayers) {
            error = `El torneo admite un máximo de ${current.maxPlayers} jugadores.`;
            break;
          }
          known.add(normalizeName(name));
          created.push({
            id: uid(),
            name,
            active: true,
            tieBreaker: current.players.length + created.length + 1,
          });
        }
        if (created.length)
          mutate(
            id,
            (t) => {
              t.players.push(...created);
            },
            (t) => insertPlayers(t.id, created),
          );
        return {
          added: created.length,
          addedIds: created.map((player) => player.id),
          duplicate,
          error,
        };
      },
      renamePlayer(id, playerId, name) {
        const clean = name.trim();
        if (!clean) return 'El nombre es obligatorio.';
        const current = tournaments.find((t) => t.id === id);
        const player = current?.players.find((p) => p.id === playerId);
        if (player?.profileId) return i18n.t('app.tournament.linkedPlayerNameManaged');
        if (
          current?.players.some(
            (p) => p.id !== playerId && normalizeName(p.name) === normalizeName(clean),
          )
        )
          return 'Ese nombre ya existe en este torneo.';
        mutate(
          id,
          (t) => {
            const player = t.players.find((p) => p.id === playerId);
            if (player) player.name = clean;
          },
          (t) => persistPlayer(t.players.find((p) => p.id === playerId)!),
        );
        return undefined;
      },
      togglePlayer(id, playerId) {
        mutate(
          id,
          (t) => {
            const player = t.players.find((p) => p.id === playerId);
            if (player) player.active = !player.active;
          },
          (t) => persistPlayer(t.players.find((p) => p.id === playerId)!),
        );
      },
      removePlayer(id, playerId) {
        const t = tournaments.find((item) => item.id === id);
        if (t?.rounds.some((round) => round.pods.some((pod) => pod.playerIds.includes(playerId))))
          return 'No se puede eliminar un jugador que ya participó en una ronda.';
        mutate(
          id,
          (t) => {
            t.players = t.players.filter((p) => p.id !== playerId);
          },
          () => removeRemotePlayer(playerId),
        );
        return undefined;
      },
      async generateRound(id) {
        const current = tournaments.find((item) => item.id === id);
        if (!current) return;
        const next = copy(current);
        if (next.status === 'finalizado') return 'Un torneo finalizado es solo de lectura.';
        if (next.rounds.some((round) => round.status !== 'completada'))
          return 'Completa la ronda actual antes de generar otra.';
        if (next.rounds.length >= next.plannedRounds)
          return 'Ya se generaron todas las rondas planificadas.';
        const duplicateManualPlayers = manualParticipantNameConflicts(next.players);
        if (duplicateManualPlayers.length)
          return i18n.t('app.tournament.resolveManualNameConflict', {
            names: duplicateManualPlayers.map((player) => player.name).join(', '),
          });
        const players = next.players.filter((player) => player.active);
        if (players.length < 3)
          return 'Se requieren al menos tres jugadores activos para generar una ronda.';
        let created: Tournament['rounds'][number];
        try {
          const seed = Math.floor(Math.random() * 2 ** 31);
          const points = Object.fromEntries(
            standings(next).map((row) => [row.player.id, row.points]),
          );
          const groups = makePairings(players, next.rounds, points, seed, next.maxTables);
          created = {
            id: uid(),
            number: next.rounds.length + 1,
            status: 'borrador',
            seed,
            pods: groups.map((playerIds, index) => ({ id: uid(), number: index + 1, playerIds })),
          };
          next.rounds.push(created);
        } catch (reason) {
          return reason instanceof Error
            ? reason.message
            : 'No se pudo distribuir a los jugadores.';
        }
        if (supabaseConfigured)
          try {
            await insertRound(next.id, created);
          } catch (reason) {
            await refresh(ownerId, isSuperAdmin);
            const message =
              reason instanceof Error ? reason.message : 'No se pudo generar la ronda.';
            return message.includes('Rename the manual participant')
              ? i18n.t('app.tournament.resolveManualNameConflictFallback')
              : message;
          }
        setTournaments((items) => items.map((item) => (item.id === id ? next : item)));
        return undefined;
      },
      startRound(id, roundId) {
        const current = findRound(tournaments, id, roundId);
        if (!current) return undefined;
        if (current.status !== 'borrador') return 'Esta ronda ya fue iniciada o terminada.';
        mutate(
          id,
          (t) => {
            const round = t.rounds.find((r) => r.id === roundId);
            if (round?.status !== 'borrador') return;
            round.status = 'activa';
            round.startedAt = new Date().toISOString();
            round.endedAt = undefined;
          },
          (t) => persistRound(t.rounds.find((r) => r.id === roundId)!),
        );
        return undefined;
      },
      setRoundStatus(id, roundId, status) {
        mutate(
          id,
          (t) => {
            const round = t.rounds.find((r) => r.id === roundId);
            if (round) round.status = status;
          },
          (t) => persistRound(t.rounds.find((r) => r.id === roundId)!),
        );
      },
      movePlayer(id, roundId, playerId, targetPodId) {
        const check = moveCheck(findRound(tournaments, id, roundId), playerId, targetPodId);
        if (!check.allowed) return check.error;
        mutate(
          id,
          (t) => {
            const round = t.rounds.find((r) => r.id === roundId);
            if (!moveCheck(round, playerId, targetPodId).allowed) return;
            const source = round!.pods.find((pod) => pod.playerIds.includes(playerId))!;
            source.playerIds = source.playerIds.filter((item) => item !== playerId);
            round!.pods.find((pod) => pod.id === targetPodId)!.playerIds.push(playerId);
          },
          (t) => persistRoundMembers(t.rounds.find((r) => r.id === roundId)!.pods),
        );
        return undefined;
      },
      completeRound(id, roundId) {
        if (pendingWrites.current > 0)
          return 'Espera a que se guarden los resultados antes de terminar la ronda.';
        const current = tournaments.find((item) => item.id === id);
        const currentRound = current?.rounds.find((r) => r.id === roundId);
        if (!current || !currentRound || currentRound.status === 'completada') return undefined;
        if (currentRound.status !== 'activa') return 'Primero debes iniciar la ronda.';
        const pending = pendingPods(current, currentRound.pods);
        if (pending.length)
          return i18n.t('app.messages.podsPending', {
            count: pending.length,
            tables: pending.map((pod) => pod.number).join(', '),
          });
        mutate(
          id,
          (t) => {
            const round = t.rounds.find((r) => r.id === roundId);
            if (round?.status !== 'activa' || pendingPods(t, round.pods).length) return;
            round.status = 'completada';
            round.endedAt = new Date().toISOString();
            if (round.number === t.plannedRounds)
              sessionStorage.setItem('torneos-tcg.completed-tournament', t.id);
          },
          (t) => persistRound(t.rounds.find((r) => r.id === roundId)!),
        );
        return undefined;
      },
      savePod(id, roundId, podId, pod) {
        const current = tournaments.find((item) => item.id === id);
        const round = current?.rounds.find((item) => item.id === roundId);
        if (!current || !round?.pods.some((item) => item.id === podId))
          return i18n.t('app.messages.completeResults');
        const reason = podSaveError(current, pod);
        if (reason) return i18n.t(`app.messages.${reason}`);
        const prepared = preparePodForSave(current, pod);
        setTournaments((items) =>
          items.map((item) => {
            if (item.id !== id) return item;
            const next = copy(item);
            const target = next.rounds.find((r) => r.id === roundId);
            const index = target?.pods.findIndex((p) => p.id === podId) ?? -1;
            if (target && index >= 0) target.pods[index] = prepared;
            return next;
          }),
        );
        // El envío se sigue mesa por mesa: la mesa dice "guardando" hasta que Supabase confirma.
        if (supabaseConfigured) {
          setPodStatus((status) => ({ ...status, [podId]: 'saving' }));
          run(async () => {
            try {
              await persistPod(prepared, current.tracksWinMethod !== undefined);
            } catch (error) {
              failedPods.current.add(podId);
              setPodStatus((status) => ({ ...status, [podId]: 'failed' }));
              throw error;
            }
            if (failedPods.current.delete(podId) && !failedPods.current.size)
              setRemoteError(undefined);
            setPodStatus(({ [podId]: _saved, ...rest }) => rest);
          });
        }
        return i18n.t('app.tournament.resultSaved', { round: round.number, table: pod.number });
      },
      podSaveState(podId) {
        return podStatus[podId];
      },
      reopenRound(id, roundId) {
        const current = tournaments.find((item) => item.id === id);
        const round = current?.rounds.find((item) => item.id === roundId);
        if (!current || !round) return undefined;
        const reason = reopenRoundError(current, round);
        if (reason) return i18n.t(`app.tournament.reopenErrors.${reason}`);
        mutate(
          id,
          (t) => {
            const target = t.rounds.find((r) => r.id === roundId);
            if (!target) return;
            target.status = 'activa';
            target.endedAt = undefined;
          },
          (t) => persistRound(t.rounds.find((r) => r.id === roundId)!),
        );
        // Terminar la última ronda deja pendiente ir a la clasificación; reabierta, ya no.
        if (sessionStorage.getItem('torneos-tcg.completed-tournament') === id)
          sessionStorage.removeItem('torneos-tcg.completed-tournament');
        return undefined;
      },
      deleteLastRound(id) {
        const deleted = tournaments.find((item) => item.id === id)?.rounds.at(-1);
        if (!deleted) return 'No hay rondas que eliminar.';
        mutate(
          id,
          (t) => {
            if (t.rounds.at(-1)?.id === deleted.id) t.rounds.pop();
          },
          () => deleteRemoteRound(deleted.id),
        );
        return undefined;
      },
      standingsFor(id) {
        const t = tournaments.find((item) => item.id === id);
        return t ? standings(t) : [];
      },
    }),
    [tournaments, ownerId, ready, remoteError, isSuperAdmin, podStatus],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useTournaments() {
  const value = useContext(Context);
  if (!value) throw new Error('TournamentProvider no disponible');
  return value;
}
export function useTournament(id?: string) {
  return useTournaments().tournaments.find((t) => t.id === id);
}
