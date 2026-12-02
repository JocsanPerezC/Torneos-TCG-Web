import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { field, panel, primary } from '@/components/ui/classes';
import type { Tournament } from '@/domain/types';

/** Pestaña Jugadores: búsqueda y alta de varios jugadores a la vez (uno por línea). */
export function TrialPlayers({
  tournament,
  onAddPlayers,
}: {
  tournament: Tournament;
  /** Devuelve si se agregó alguno: entonces se cierra el formulario. */
  onAddPlayers: (names: string[]) => boolean;
}) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [playerSearch, setPlayerSearch] = useState('');
  const locked = tournament.status === 'finalizado';
  const filteredPlayers = tournament.players.filter((player) =>
    player.name.toLocaleLowerCase().includes(playerSearch.trim().toLocaleLowerCase()),
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const names = String(new FormData(form).get('names'))
      .split('\n')
      .map((name) => name.trim())
      .filter(Boolean);
    if (!onAddPlayers(names)) return;
    form.reset();
    setAdding(false);
  };
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{t('landing.trial.tabs.players')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('landing.trial.playerCount', {
              count: tournament.players.length,
              max: tournament.maxPlayers,
            })}
          </p>
        </div>
        <button disabled={locked} onClick={() => setAdding(true)} className={primary}>
          <Plus size={16} />
          {t('landing.trial.addPlayers')}
        </button>
      </div>
      <label className="mt-5 block">
        <span className="sr-only">{t('app.tournament.searchPlayers')}</span>
        <input
          type="search"
          value={playerSearch}
          onChange={(event) => setPlayerSearch(event.target.value)}
          placeholder={t('app.tournament.searchPlayers')}
          className={`${field} mt-0 max-w-md`}
        />
      </label>
      <div className="mt-4 max-h-[32rem] space-y-2 overflow-y-auto pr-1">
        {filteredPlayers.map((player) => (
          <div
            key={player.id}
            className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
          >
            <span className="font-semibold">{player.name}</span>
            <span className="text-xs font-bold text-primary-strong">
              {t('landing.trial.active')}
            </span>
          </div>
        ))}
        {!filteredPlayers.length && (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            {playerSearch ? t('app.tournament.noPlayersFound') : t('landing.trial.noPlayers')}
          </p>
        )}
      </div>
      {adding && (
        <Modal
          title={t('landing.trial.addPlayers')}
          description={t('landing.trial.addPlayersDescription')}
          onClose={() => setAdding(false)}
        >
          <form className="space-y-4" onSubmit={submit}>
            <textarea
              required
              name="names"
              rows={7}
              className={`${field} mt-0 resize-y`}
              placeholder={t('landing.trial.playersPlaceholder')}
            />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                {t('app.common.cancel')}
              </Button>
              <button className={primary}>
                <Plus size={16} />
                {t('landing.trial.addPlayers')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
