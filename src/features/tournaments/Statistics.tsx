import { tournamentStatistics, winMethodStatistics } from '@/domain/statistics';
import { BattleLedger } from '@/components/tournament/BattleLedger';

import { Current } from '@/features/tournaments/currentTournament';

export function Statistics() {
  const tournament = Current();
  return (
    <BattleLedger
      statistics={tournamentStatistics(tournament)}
      winMethods={winMethodStatistics(tournament)}
      tracksKills={tournament.tracksKills !== false}
      tracksFirstBlood={tournament.tracksFirstBlood === true}
    />
  );
}
