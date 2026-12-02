import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Coins, Crown, Dices, Maximize, Minimize, RotateCcw } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { LIFE_OPTIONS, PLAYER_OPTIONS } from '@/domain/lifeCounter';
import type { useFullscreen } from '@/features/counter/screen';

export type ToolKind = 'die' | 'coin' | 'first';
export type ToolResult = {
  label: string;
  value: string;
  kind: ToolKind;
  rolling: boolean;
  id: number;
};

/** Panel del centro de la mesa: azar, cantidad de jugadores, vida inicial y salir. */
export function CounterTools({
  players,
  startingLife,
  result,
  rolling,
  fullscreen,
  onRoll,
  onFlip,
  onChooseFirst,
  onRestart,
  onClose,
}: {
  players: number;
  startingLife: number;
  result?: ToolResult;
  rolling: boolean;
  fullscreen: ReturnType<typeof useFullscreen>;
  onRoll: (sides: number) => void;
  onFlip: () => void;
  onChooseFirst: () => void;
  onRestart: (players: number, startingLife: number) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Modal title={t('app.counter.tools')} onClose={onClose} dialogClassName="counter-tools">
      {result && (
        <output
          className={`counter-tools__result is-${result.kind}${result.rolling ? ' is-rolling' : ''}`}
          aria-live={result.rolling ? 'off' : 'polite'}
        >
          <span>{result.label}</span>
          <strong key={result.rolling ? 'rolling' : result.id}>{result.value}</strong>
        </output>
      )}
      <div className="counter-tools__actions">
        <button type="button" disabled={rolling} onClick={() => onRoll(6)}>
          <Dices aria-hidden="true" />
          {t('app.counter.die', { sides: 6 })}
        </button>
        <button type="button" disabled={rolling} onClick={() => onRoll(20)}>
          <Dices aria-hidden="true" />
          {t('app.counter.die', { sides: 20 })}
        </button>
        <button type="button" disabled={rolling} onClick={onFlip}>
          <Coins aria-hidden="true" />
          {t('app.counter.coin')}
        </button>
        <button type="button" disabled={rolling} onClick={onChooseFirst}>
          <Crown aria-hidden="true" />
          {t('app.counter.firstPlayer')}
        </button>
      </div>

      <fieldset className="counter-tools__option">
        <legend>{t('app.counter.players')}</legend>
        <div>
          {PLAYER_OPTIONS.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={option === players}
              onClick={() => onRestart(option, startingLife)}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="counter-tools__option">
        <legend>{t('app.counter.startingLife')}</legend>
        <div>
          {LIFE_OPTIONS.map((life) => (
            <button
              type="button"
              key={life}
              aria-pressed={startingLife === life}
              onClick={() => onRestart(players, life)}
            >
              {life}
            </button>
          ))}
        </div>
      </fieldset>
      <button
        type="button"
        className="app-button app-button--secondary counter-tools__reset"
        onClick={() => {
          onRestart(players, startingLife);
          onClose();
        }}
      >
        <RotateCcw aria-hidden="true" />
        {t('app.counter.reset')}
      </button>
      {fullscreen.supported && (
        <button
          type="button"
          className="app-button app-button--secondary counter-tools__back"
          onClick={() => {
            void fullscreen.toggle();
            onClose();
          }}
        >
          {fullscreen.active ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
          {t(fullscreen.active ? 'app.counter.exitFullscreen' : 'app.counter.fullscreen')}
        </button>
      )}
      <button
        type="button"
        className="app-button app-button--secondary counter-tools__back"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard'))}
      >
        <ArrowLeft aria-hidden="true" />
        {t('app.counter.back')}
      </button>
    </Modal>
  );
}
