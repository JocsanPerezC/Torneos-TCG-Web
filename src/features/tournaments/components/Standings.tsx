import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useTournaments } from '@/state/TournamentContext';
import { StandingsPodium } from '@/components/tournament/StandingsPodium';
import { StandingsTable } from '@/components/tournament/StandingsTable';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { primary } from '@/components/ui/classes';
import i18n from '@/i18n';

export function Standings() {
  const { id } = useParams();
  const { standingsFor, tournaments } = useTournaments();
  const rows = standingsFor(id!);
  const tournament = tournaments.find((item) => item.id === id);
  const tracksKills = tournament?.tracksKills !== false;
  const tracksFirstBlood = tournament?.tracksFirstBlood === true;
  const previousRanks = useRef(new Map<string, number>());
  const [movedRankIds, setMovedRankIds] = useState<string[]>([]);
  const [showInfo, setShowInfo] = useState(false);
  const movedRanksTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const nextRanks = new Map(rows.map((row) => [row.player.id, row.rank]));
    if (!previousRanks.current.size) {
      previousRanks.current = nextRanks;
      return;
    }
    const changed = rows
      .filter((row) => previousRanks.current.get(row.player.id) !== row.rank)
      .map((row) => row.player.id);
    previousRanks.current = nextRanks;
    if (!changed.length) return;
    setMovedRankIds(changed);
    if (movedRanksTimer.current) window.clearTimeout(movedRanksTimer.current);
    movedRanksTimer.current = window.setTimeout(() => setMovedRankIds([]), 320);
  }, [rows]);
  useEffect(
    () => () => {
      if (movedRanksTimer.current) window.clearTimeout(movedRanksTimer.current);
    },
    [],
  );
  return (
    <section className="standings-board">
      <header>
        <h2>
          {i18n.t('app.tournament.standings')}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="app-help"
            aria-label={i18n.t('app.tournament.standingsInfo.button')}
            aria-haspopup="dialog"
            title={i18n.t('app.tournament.standingsInfo.button')}
            onClick={() => setShowInfo(true)}
          >
            <Info aria-hidden />
          </Button>
        </h2>
      </header>
      {showInfo && (
        <Modal
          title={i18n.t('app.tournament.standingsInfo.title')}
          description={i18n.t('app.tournament.standingsInfo.description')}
          onClose={() => setShowInfo(false)}
        >
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
            {(['points', 'results', 'winRate', 'kills', 'opponents', 'shared'] as const)
              .filter((step) => tracksKills || step !== 'kills')
              .map((step) => (
                <li key={step}>{i18n.t(`app.tournament.standingsInfo.${step}`)}</li>
              ))}
          </ol>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            {i18n.t('app.tournament.standingsInfo.outcomes')}
          </p>
          <div className="mt-5 flex justify-end">
            <Button className={primary} onClick={() => setShowInfo(false)}>
              {i18n.t('app.tournament.standingsInfo.close')}
            </Button>
          </div>
        </Modal>
      )}
      {rows.length > 0 && (
        <StandingsPodium rows={rows} tracksKills={tracksKills} movedRankIds={movedRankIds} />
      )}
      <StandingsTable
        rows={rows}
        tracksKills={tracksKills}
        tracksFirstBlood={tracksFirstBlood}
        movedRankIds={movedRankIds}
      />
    </section>
  );
}
