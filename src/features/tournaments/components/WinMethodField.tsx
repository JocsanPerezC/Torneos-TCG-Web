import { useId, useState } from 'react';
import type { WinMethod } from '@/domain/winMethods';
import { winMethodIcons } from '@/features/tournaments/components/winMethodIcons';
import i18n from '@/i18n';

/**
 * "¿Cómo ganó…?" en la mesa: una sola forma, opcional. Tocar la elegida la quita.
 * El valor viaja en un campo oculto (`name`) para el formulario de la mesa.
 */
export function WinMethodField({
  winnerName,
  methods,
  defaultValue,
  name = 'winMethod',
}: {
  winnerName: string;
  methods: WinMethod[];
  defaultValue?: WinMethod;
  name?: string;
}) {
  const groupName = useId();
  const [chosen, setChosen] = useState<WinMethod | undefined>(defaultValue);
  const value = chosen && methods.includes(chosen) ? chosen : undefined;

  return (
    <fieldset className="win-method-field">
      <legend>
        {i18n.t('app.winMethods.question', { name: winnerName })}
        <small>{i18n.t('app.winMethods.optional')}</small>
      </legend>
      <input type="hidden" name={name} value={value ?? ''} />
      <div className="win-method-chips">
        {methods.map((method) => {
          const Icon = winMethodIcons[method];
          return (
            <label
              key={method}
              className={`win-method-chip${value === method ? ' is-selected' : ''}`}
            >
              <input
                className="sr-only"
                type="radio"
                name={groupName}
                checked={value === method}
                onChange={() => setChosen(method)}
                onClick={() => value === method && setChosen(undefined)}
              />
              <Icon aria-hidden />
              {i18n.t(`app.winMethods.${method}`)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Etiqueta "cómo ganó" junto al ganador, en la mesa ya guardada y en la vista pública. */
export function WinMethodTag({ method }: { method: WinMethod }) {
  const Icon = winMethodIcons[method];
  return (
    <span className="win-method-tag">
      <Icon aria-hidden />
      {i18n.t(`app.winMethods.${method}`)}
    </span>
  );
}
