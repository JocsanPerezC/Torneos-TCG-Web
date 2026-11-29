import { useState } from 'react';
import { CircleX, Equal, Trophy, type LucideIcon } from 'lucide-react';
import type { ResultOutcome } from '@/domain/types';
import i18n from '@/i18n';

/**
 * Victoria, Derrota o Empate de un jugador: una sola opción, que se puede volver a tocar para
 * quitarla. Controlado con `value` (`null`: ninguno); sin `value`, arranca en `outcome`.
 */
export function OutcomeButtons({
  playerId,
  playerName,
  outcome,
  value,
  onChange,
  invalid = false,
  describedBy,
}: {
  playerId: string;
  /** Para la leyenda: "Resultado de Ana". */
  playerName?: string;
  outcome?: ResultOutcome;
  value?: ResultOutcome | null;
  onChange?: (outcome: ResultOutcome | undefined) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [own, setOwn] = useState<ResultOutcome | undefined>(outcome);
  const selected = value === undefined ? own : (value ?? undefined);
  const choose = (next: ResultOutcome | undefined) => {
    setOwn(next);
    onChange?.(next);
  };
  const options: { value: ResultOutcome; Icon: LucideIcon; label: string }[] = [
    { value: 'win', Icon: Trophy, label: i18n.t('app.common.win') },
    { value: 'loss', Icon: CircleX, label: i18n.t('app.common.loss') },
    { value: 'draw', Icon: Equal, label: i18n.t('app.common.draw') },
  ];
  return (
    <fieldset
      className={`outcome-chips${invalid ? ' is-invalid' : ''}`}
      aria-describedby={describedBy}
    >
      <legend className="sr-only">
        {playerName
          ? i18n.t('app.tournament.outcomeFor', { player: playerName })
          : i18n.t('app.common.outcome')}
      </legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={`outcome-chips__option outcome-chips__option--${option.value} ${selected === option.value ? 'is-selected' : ''}`}
        >
          <input
            className="sr-only"
            type="radio"
            name={`outcome-choice-${playerId}`}
            value={option.value}
            checked={selected === option.value}
            aria-invalid={invalid || undefined}
            onChange={() => choose(option.value)}
            // Tocar el resultado elegido lo quita (un radio no lo hace solo).
            onClick={() => {
              if (selected === option.value) choose(undefined);
            }}
          />
          <option.Icon aria-hidden size={15} strokeWidth={2.25} />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
