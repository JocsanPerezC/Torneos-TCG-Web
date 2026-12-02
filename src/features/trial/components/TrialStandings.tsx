import { LockKeyhole } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { panel } from '@/components/ui/classes';
import { standings } from '@/domain/scoring';
import type { Tournament } from '@/domain/types';

/** Pestaña Clasificación: solo el podio; el resto se ve con una cuenta. */
export function TrialStandings({ tournament }: { tournament: Tournament }) {
  const { t } = useTranslation();
  const rows = standings(tournament);
  const tracksKills = tournament.tracksKills !== false;
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">{t('landing.trial.tabs.standings')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('landing.trial.standingsDescription')}
      </p>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[430px] text-left text-sm">
          <thead>
            <tr>
              <th className="p-2">#</th>
              <th className="p-2">{t('landing.trial.player')}</th>
              <th className="p-2">{t('landing.trial.points')}</th>
              {tracksKills && <th className="p-2">{t('landing.trial.kills')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 3).map((row) => (
              <tr key={row.player.id} className="border-b border-border">
                <td className="p-2 font-bold text-accent">{row.rank}</td>
                <td className="p-2 font-semibold">{row.player.name}</td>
                <td className="p-2">{row.points}</td>
                {tracksKills && <td className="p-2">{row.kills}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <p className="mt-5 text-sm text-muted-foreground">{t('landing.trial.noStandings')}</p>
      )}
      {rows.length > 3 && (
        <div className="mt-5 rounded-2xl border border-dashed border-border bg-secondary/50 p-5 text-center">
          <LockKeyhole className="mx-auto text-violet" size={20} />
          <p className="mt-2 font-bold">{t('landing.trial.standingsLocked')}</p>
        </div>
      )}
    </section>
  );
}
