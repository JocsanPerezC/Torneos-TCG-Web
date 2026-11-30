import { useNavigate, useParams } from 'react-router-dom';
import { startTransition, useState, type FormEvent } from 'react';
import { CircleAlert, Minus, Plus, Trash2 } from 'lucide-react';
import { useTournaments } from '@/state/TournamentContext';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { Notice } from '@/components/feedback/Notice';
import { ConfirmModal } from '@/components/feedback/ConfirmModal';
import i18n from '@/i18n';
import { HouseRulesFields, type HouseRules } from '@/components/tournament/HouseRulesFields';
import { enabledWinMethods } from '@/domain/winMethods';
import { cleanRuleTags, isBracket } from '@/domain/tournamentRules';

import { Current } from '@/features/tournaments/currentTournament';
import { field, primary } from '@/components/ui/classes';

type SettingsNumberField = 'rounds' | 'maxPlayers' | 'maxTables';

export function Settings() {
  const tournament = Current();
  const { id } = useParams();
  const navigate = useNavigate();
  const { updateTournament, removeTournament } = useTournaments();
  const [message, setMessage] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [rounds, setRounds] = useState(String(tournament.plannedRounds));
  const [maxPlayers, setMaxPlayers] = useState(String(tournament.maxPlayers));
  const [maxTables, setMaxTables] = useState(String(tournament.maxTables));
  const [rules, setRules] = useState<HouseRules>({
    tracksKills: tournament.tracksKills !== false,
    tracksFirstBlood: tournament.tracksFirstBlood === true,
    tracksWinMethod: tournament.tracksWinMethod === true,
    winMethods: enabledWinMethods(tournament.winMethods),
    maxBracket: isBracket(tournament.maxBracket) ? tournament.maxBracket : null,
    ruleTags: cleanRuleTags(tournament.ruleTags),
  });
  const limits = {
    rounds: Math.max(1, tournament.rounds.length),
    maxPlayers: Math.max(3, tournament.players.length),
    maxTables: 1,
  } as const;
  const values = { rounds, maxPlayers, maxTables } as const;

  function setNumber(fieldName: SettingsNumberField, rawValue: string) {
    const value = rawValue.replace(/\D/g, '');
    if (fieldName === 'rounds') setRounds(value);
    if (fieldName === 'maxPlayers') setMaxPlayers(value);
    if (fieldName === 'maxTables') setMaxTables(value);
  }

  function changeNumber(fieldName: SettingsNumberField, change: number) {
    const minimum = limits[fieldName];
    const next = Math.max(minimum, (Number(values[fieldName]) || minimum) + change);
    setNumber(fieldName, String(next));
  }

  function numberInput(fieldName: SettingsNumberField, label: string) {
    return (
      <div className="settings-desk__stepper">
        <label htmlFor={`settings-${fieldName}`}>{label}</label>
        <div>
          <Button
            type="button"
            variant="outline"
            className="settings-desk__stepper-button"
            onClick={() => changeNumber(fieldName, -1)}
            aria-label={i18n.t('app.createTournament.decrease', { label })}
          >
            <Minus aria-hidden size={16} />
          </Button>
          <input
            required
            id={`settings-${fieldName}`}
            name={fieldName}
            value={values[fieldName]}
            inputMode="numeric"
            pattern="[0-9]*"
            onChange={(event) => setNumber(fieldName, event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            className="settings-desk__stepper-button"
            onClick={() => changeNumber(fieldName, 1)}
            aria-label={i18n.t('app.createTournament.increase', { label })}
          >
            <Plus aria-hidden size={16} />
          </Button>
        </div>
      </div>
    );
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const plannedRounds = Number(form.get('rounds'));
    const maxPlayers = Number(form.get('maxPlayers'));
    const maxTables = Number(form.get('maxTables'));
    if (
      !Number.isInteger(plannedRounds) ||
      plannedRounds < tournament.rounds.length ||
      plannedRounds < 1
    )
      return setMessage(i18n.t('app.createTournament.invalidLimits'));
    if (
      !Number.isInteger(maxPlayers) ||
      maxPlayers < tournament.players.length ||
      !Number.isInteger(maxTables) ||
      maxTables < 1
    )
      return setMessage(i18n.t('app.createTournament.invalidLimits'));
    updateTournament(id!, {
      name: String(form.get('name')).trim(),
      format: String(form.get('format')).trim(),
      plannedRounds,
      maxPlayers,
      maxTables,
      tracksKills: rules.tracksKills,
      tracksFirstBlood: rules.tracksFirstBlood,
      // Apagada solo se envía si la base ya conoce la columna (ver winMethodColumns).
      ...(rules.tracksWinMethod || tournament.tracksWinMethod !== undefined
        ? { tracksWinMethod: rules.tracksWinMethod, winMethods: rules.winMethods }
        : {}),
      // Igual con el bracket y las etiquetas: sin la columna, solo si se usan.
      ...(rules.maxBracket !== null ||
      rules.ruleTags.length > 0 ||
      tournament.maxBracket !== undefined ||
      tournament.ruleTags !== undefined
        ? { maxBracket: rules.maxBracket, ruleTags: rules.ruleTags }
        : {}),
      isPublic: true,
    });
    setMessage('');
    showToast(i18n.t('app.tournament.settingsSaved'));
  }
  const canFinish = !tournament.rounds.some((round) => round.status !== 'completada');
  return (
    <section className="settings-desk">
      <div className="min-w-0">
        <form onSubmit={save} className="settings-desk__form">
          <header>
            <h2>{i18n.t('app.tournament.settingsTitle')}</h2>
          </header>
          {message && <Notice error>{message}</Notice>}
          <section className="settings-desk__section" aria-labelledby="settings-details-title">
            <h3 id="settings-details-title">{i18n.t('app.tournament.settingsDetails')}</h3>
            <div className="settings-desk__fields">
              <label>
                {i18n.t('app.common.name')}
                <input required name="name" defaultValue={tournament.name} className={field} />
              </label>
              <label>
                {i18n.t('app.createTournament.gameOrFormat')}
                <input required name="format" defaultValue={tournament.format} className={field} />
              </label>
            </div>
          </section>
          <section className="settings-desk__section" aria-labelledby="settings-size-title">
            <h3 id="settings-size-title">{i18n.t('app.tournament.settingsSize')}</h3>
            <div className="settings-desk__steppers">
              {numberInput('rounds', i18n.t('app.createTournament.rounds'))}
              {numberInput('maxPlayers', i18n.t('app.createTournament.maxPlayersShort'))}
              {numberInput('maxTables', i18n.t('app.createTournament.maxTablesShort'))}
            </div>
          </section>
          <fieldset className="settings-desk__rules" disabled={tournament.status === 'finalizado'}>
            <legend>{i18n.t('app.createTournament.gameRules')}</legend>
            <p>{i18n.t('app.createTournament.gameRulesHelp')}</p>
            <HouseRulesFields value={rules} onChange={setRules} />
            <p className="settings-desk__hint">{i18n.t('app.tournament.pointsManual')}</p>
          </fieldset>
          <div className="settings-desk__actions">
            <Button disabled={tournament.status === 'finalizado'} className={primary}>
              {i18n.t('app.tournament.saveChanges')}
            </Button>
          </div>
        </form>
      </div>
      <div className="settings-desk__side">
        <aside className="settings-desk__finish">
          <CircleAlert aria-hidden />
          <div>
            <h2>{i18n.t('app.tournament.settingsFinish')}</h2>
            <p>{i18n.t('app.tournament.settingsFinishHelp')}</p>
          </div>
          {tournament.status === 'finalizado' ? (
            <Button
              className="app-button app-button--secondary"
              onClick={() => {
                updateTournament(id!, { status: 'activo' });
                showToast(i18n.t('app.tournament.tournamentReopened'));
              }}
            >
              {i18n.t('app.tournament.reopenTournament')}
            </Button>
          ) : (
            <Button
              disabled={!canFinish}
              variant="outline"
              className="app-button app-button--danger"
              onClick={() => setFinishing(true)}
            >
              {i18n.t('app.tournament.finishTournament')}
            </Button>
          )}
        </aside>
        {/* Eliminar vive aquí y no en la tarjeta del panel: es la acción más grave y la menos usada. */}
        <aside className="settings-desk__finish settings-desk__delete">
          <Trash2 aria-hidden />
          <div>
            <h2>{i18n.t('app.tournament.deleteTitle')}</h2>
            <p>{i18n.t('app.tournament.settingsDeleteHelp')}</p>
          </div>
          <Button
            variant="outline"
            className="app-button app-button--danger"
            onClick={() => setDeleting(true)}
          >
            {i18n.t('app.tournament.deleteTitle')}
          </Button>
        </aside>
      </div>
      {finishing && (
        <ConfirmModal
          title={i18n.t('app.tournament.finishTournament')}
          description={i18n.t('app.tournament.finishHelp')}
          confirmLabel={i18n.t('app.tournament.finishTournament')}
          destructive
          onClose={() => setFinishing(false)}
          onConfirm={() => {
            updateTournament(id!, { status: 'finalizado' });
            showToast(i18n.t('app.tournament.tournamentFinished'));
            setFinishing(false);
          }}
        />
      )}
      {deleting && (
        <ConfirmModal
          title={i18n.t('app.tournament.deleteTitle')}
          description={i18n.t('app.tournament.deleteDescription', { name: tournament.name })}
          confirmLabel={i18n.t('app.tournament.deleteTitle')}
          destructive
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false);
            // La navegación del router es una transición: el borrado va en la misma, para que la
            // pantalla del torneo no llegue a mostrar "no encontrado". El aviso de éxito sale
            // solo si la base confirmó el borrado; si falla, se ve el motivo.
            startTransition(() => {
              navigate('/dashboard/tournaments', { replace: true });
              void removeTournament(id!).then((deleted) => {
                if (deleted) showToast(i18n.t('app.tournament.tournamentDeleted'));
              });
            });
          }}
        />
      )}
    </section>
  );
}
