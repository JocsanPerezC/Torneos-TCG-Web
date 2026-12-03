import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AccountLock } from '@/features/trial/components/AccountLock';
import { TrialOverview } from '@/features/trial/components/TrialOverview';
import { TrialPlayers } from '@/features/trial/components/TrialPlayers';
import { TrialRounds } from '@/features/trial/components/TrialRounds';
import { TrialSettings } from '@/features/trial/components/TrialSettings';
import { TrialSetup } from '@/features/trial/components/TrialSetup';
import { TrialShell } from '@/features/trial/components/TrialShell';
import { TrialStandings } from '@/features/trial/components/TrialStandings';
import type { HouseRules } from '@/components/tournament/HouseRulesFields';
import { makePairings } from '@/domain/pairing';
import { pairingErrorMessage } from '@/state/tournamentMessages';
import { podSaveError, preparePodForSave } from '@/domain/podSave';
import { standings } from '@/domain/scoring';
import { normalizeName, uid, type Pod, type Tournament } from '@/domain/types';
import { WIN_METHODS } from '@/domain/winMethods';

type TrialTab = 'overview' | 'players' | 'rounds' | 'standings' | 'statistics' | 'settings';

/** Torneo de prueba sin cuenta: vive solo en memoria y muestra las pestañas de un torneo real. */
export function TrialPage() {
  const { t } = useTranslation();
  const [tournament, setTournament] = useState<Tournament>();
  const [tab, setTab] = useState<TrialTab>('overview');
  const [message, setMessage] = useState('');
  // Reglas de la casa del torneo de prueba: arranca con kills, como antes.
  const [rules, setRules] = useState<HouseRules>({
    tracksKills: true,
    tracksFirstBlood: false,
    tracksWinMethod: false,
    winMethods: [...WIN_METHODS],
    maxBracket: null,
    ruleTags: [],
  });

  const updateTournament = (change: (current: Tournament) => void) => {
    setTournament((current) => {
      if (!current) return current;
      const next = structuredClone(current);
      change(next);
      return next;
    });
  };

  function createTournament(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const plannedRounds = Number(values.get('rounds'));
    const maxPlayers = Number(values.get('maxPlayers'));
    const maxTables = Number(values.get('maxTables'));
    const name = String(values.get('name')).trim();

    if (
      !name ||
      !Number.isInteger(plannedRounds) ||
      plannedRounds < 1 ||
      !Number.isInteger(maxPlayers) ||
      maxPlayers < 3 ||
      !Number.isInteger(maxTables) ||
      maxTables < 1
    ) {
      setMessage(t('landing.trial.invalidSetup'));
      return;
    }

    setTournament({
      id: uid(),
      ownerId: 'trial',
      name,
      format: String(values.get('format')).trim() || 'Commander',
      information: '',
      plannedRounds,
      status: 'activo',
      isPublic: false,
      publicSlug: '',
      maxPlayers,
      maxTables,
      tracksKills: rules.tracksKills,
      tracksFirstBlood: rules.tracksFirstBlood,
      tracksWinMethod: rules.tracksWinMethod,
      winMethods: rules.winMethods,
      players: [],
      rounds: [],
      createdAt: new Date().toISOString(),
    });
    setMessage('');
  }

  function addPlayers(names: string[]) {
    if (!tournament) return false;
    const known = new Set(tournament.players.map((player) => normalizeName(player.name)));
    const playersToAdd: string[] = [];
    let duplicate = false;
    let full = false;

    for (const name of names) {
      if (known.has(normalizeName(name))) {
        duplicate = true;
        continue;
      }
      if (tournament.players.length + playersToAdd.length >= tournament.maxPlayers) {
        full = true;
        break;
      }
      known.add(normalizeName(name));
      playersToAdd.push(name);
    }

    if (playersToAdd.length) {
      updateTournament((current) => {
        playersToAdd.forEach((name) =>
          current.players.push({
            id: uid(),
            name,
            active: true,
            tieBreaker: current.players.length + 1,
          }),
        );
      });
    }
    setMessage(
      full
        ? t('landing.trial.playerLimit', { count: tournament.maxPlayers })
        : playersToAdd.length
          ? t('landing.trial.playersAdded', { count: playersToAdd.length })
          : duplicate
            ? t('landing.trial.duplicatePlayer')
            : t('landing.trial.enterPlayer'),
    );
    return playersToAdd.length > 0;
  }

  function generateRound() {
    if (!tournament) return;
    if (tournament.status === 'finalizado') return setMessage(t('landing.trial.finishedReadOnly'));
    if (tournament.rounds.some((round) => round.status !== 'completada'))
      return setMessage(t('landing.trial.completeCurrentRound'));
    if (tournament.rounds.length >= tournament.plannedRounds)
      return setMessage(t('landing.trial.allRoundsGenerated'));
    const players = tournament.players.filter((player) => player.active);
    if (players.length < 3) return setMessage(t('landing.trial.minimumPlayers'));

    const seed = Math.floor(Math.random() * 2 ** 31);
    const points = Object.fromEntries(
      standings(tournament).map((row) => [row.player.id, row.points]),
    );
    let pods: string[][];
    try {
      pods = makePairings(players, tournament.rounds, points, seed, tournament.maxTables);
    } catch (reason) {
      // Por ejemplo, más jugadores de los que caben en las mesas configuradas.
      return setMessage(pairingErrorMessage(reason));
    }
    updateTournament((current) => {
      current.rounds.push({
        id: uid(),
        number: current.rounds.length + 1,
        status: 'borrador',
        seed,
        pods: pods.map((playerIds, index) => ({ id: uid(), number: index + 1, playerIds })),
      });
    });
    setMessage(t('landing.trial.roundGenerated'));
  }

  function startRound(roundId: string) {
    updateTournament((current) => {
      const round = current.rounds.find((item) => item.id === roundId);
      if (round) {
        round.status = 'activa';
        round.startedAt = new Date().toISOString();
      }
    });
    setMessage(t('landing.trial.roundStarted'));
  }

  /** Guarda una mesa con la misma validación y preparación que el torneo real. */
  function savePod(roundId: string, pod: Pod) {
    if (!tournament) return undefined;
    const reason = podSaveError(tournament, pod);
    if (reason) return t(`app.messages.${reason}`);
    const round = tournament.rounds.find((item) => item.id === roundId);
    updateTournament((current) => {
      const target = current.rounds.find((item) => item.id === roundId);
      const index = target?.pods.findIndex((item) => item.id === pod.id) ?? -1;
      if (target && index >= 0) target.pods[index] = preparePodForSave(current, pod);
    });
    return t('app.tournament.resultSaved', { round: round?.number, table: pod.number });
  }

  function completeRound(roundId: string) {
    if (!tournament) return;
    const round = tournament.rounds.find((item) => item.id === roundId);
    if (!round) return;
    const reason = round.pods.map((pod) => podSaveError(tournament, pod)).find(Boolean);
    if (reason)
      return setMessage(
        t(
          reason === 'outcomeRequired'
            ? 'landing.trial.completeOutcomes'
            : 'landing.trial.completeResults',
        ),
      );

    updateTournament((current) => {
      const currentRound = current.rounds.find((item) => item.id === roundId);
      if (currentRound) {
        currentRound.status = 'completada';
        currentRound.endedAt = new Date().toISOString();
      }
    });
    setMessage(t('landing.trial.roundCompleted'));
  }

  function finishTournament() {
    if (!tournament) return;
    if (tournament.rounds.some((round) => round.status !== 'completada'))
      return setMessage(t('landing.trial.finishIncomplete'));
    updateTournament((current) => {
      current.status = 'finalizado';
    });
    setMessage(t('landing.trial.tournamentFinished'));
  }

  if (!tournament) {
    return (
      <TrialShell>
        <TrialSetup
          message={message}
          rules={rules}
          onRulesChange={setRules}
          onCreate={createTournament}
        />
      </TrialShell>
    );
  }

  const locked = tournament.status === 'finalizado';
  const tabs: { id: TrialTab; label: string }[] = [
    { id: 'overview', label: t('landing.trial.tabs.overview') },
    { id: 'players', label: t('landing.trial.tabs.players') },
    { id: 'rounds', label: t('landing.trial.tabs.rounds') },
    { id: 'standings', label: t('landing.trial.tabs.standings') },
    { id: 'statistics', label: t('landing.trial.tabs.statistics') },
    { id: 'settings', label: t('landing.trial.tabs.settings') },
  ];

  return (
    <TrialShell>
      <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-24">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[.15em] text-accent">
              {t('landing.trial.eyebrow')}
            </p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{tournament.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{tournament.format}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${locked ? 'bg-violet-soft text-violet' : 'bg-success-soft text-primary-strong'}`}
          >
            {locked ? t('landing.trial.finished') : t('landing.trial.active')}
          </span>
        </div>
        <p className="mb-5 rounded-xl border border-dashed border-border bg-secondary/50 px-4 py-3 text-sm font-semibold text-muted-foreground">
          {t('landing.trial.reloadWarning')}
        </p>
        <nav
          aria-label={t('landing.trial.navigation')}
          className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold transition-colors ${tab === item.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        {message && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-muted-foreground"
          >
            {message}
          </p>
        )}

        {tab === 'overview' && <TrialOverview tournament={tournament} />}
        {tab === 'players' && <TrialPlayers tournament={tournament} onAddPlayers={addPlayers} />}
        {tab === 'rounds' && (
          <TrialRounds
            tournament={tournament}
            onGenerate={generateRound}
            onStart={startRound}
            onComplete={completeRound}
            onSavePod={savePod}
          />
        )}
        {tab === 'standings' && <TrialStandings tournament={tournament} />}
        {tab === 'statistics' && (
          <AccountLock
            title={t('landing.trial.statisticsTitle')}
            description={t('landing.trial.statisticsLocked')}
          />
        )}
        {tab === 'settings' && (
          <TrialSettings tournament={tournament} onFinish={finishTournament} />
        )}
      </main>
    </TrialShell>
  );
}
