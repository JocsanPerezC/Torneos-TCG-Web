import { useId, useRef, useState } from 'react';
import { Droplets, ScrollText, Swords, Trophy } from 'lucide-react';
import { WIN_METHODS, type WinMethod } from '@/domain/winMethods';
import { winMethodIcons } from '@/features/tournaments/components/winMethodIcons';
import i18n from '@/i18n';

export type HouseRules = {
  tracksKills: boolean;
  tracksFirstBlood: boolean;
  tracksWinMethod: boolean;
  winMethods: WinMethod[];
};

const DEFAULT_RULES: HouseRules = {
  tracksKills: true,
  tracksFirstBlood: false,
  tracksWinMethod: false,
  winMethods: [...WIN_METHODS],
};

/**
 * "Reglas de la casa": un interruptor maestro que despliega lo que se anota en cada mesa.
 * Apagado, solo cuentan puntos y resultado; al volver a encenderlo recupera lo que había.
 * Lo usan Crear torneo y Configuración.
 */
export function HouseRulesFields({
  value,
  onChange,
}: {
  value: HouseRules;
  onChange: (next: HouseRules) => void;
}) {
  const id = useId();
  const optionsId = `${id}-options`;
  const winMethodsId = `${id}-win-methods`;
  const anyActive = value.tracksKills || value.tracksFirstBlood || value.tracksWinMethod;
  const [open, setOpen] = useState(anyActive);
  const remembered = useRef<HouseRules>(anyActive ? value : DEFAULT_RULES);
  const set = (patch: Partial<HouseRules>) => onChange({ ...value, ...patch });

  const toggleOpen = (next: boolean) => {
    setOpen(next);
    if (next) {
      const restored = remembered.current;
      const nothing =
        !restored.tracksKills && !restored.tracksFirstBlood && !restored.tracksWinMethod;
      onChange(nothing ? DEFAULT_RULES : restored);
      return;
    }
    remembered.current = value;
    onChange({ ...value, tracksKills: false, tracksFirstBlood: false, tracksWinMethod: false });
  };

  // Siempre queda al menos una forma: sin ninguna, la regla no tendría sentido.
  const toggleMethod = (method: WinMethod) => {
    if (value.winMethods.includes(method)) {
      if (value.winMethods.length > 1)
        set({ winMethods: value.winMethods.filter((item) => item !== method) });
      return;
    }
    set({
      winMethods: WIN_METHODS.filter((item) => item === method || value.winMethods.includes(item)),
    });
  };

  const active = [
    value.tracksKills && i18n.t('app.common.kills'),
    value.tracksFirstBlood && i18n.t('app.common.firstBlood'),
    value.tracksWinMethod && i18n.t('app.winMethods.title'),
  ].filter(Boolean);
  const summary = !open
    ? i18n.t('app.houseRules.off')
    : active.length
      ? active.join(' · ')
      : i18n.t('app.houseRules.none');

  return (
    <div className={`house-rule house-rule--master${open ? ' is-open' : ''}`}>
      <div className="new-tournament-form__switches house-rule__head">
        <label className="tournament-rule tournament-rule--house">
          <span className="tournament-rule__copy">
            <ScrollText aria-hidden />
            <span>
              <strong>{i18n.t('app.houseRules.title')}</strong>
              <small>{summary}</small>
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={open}
            aria-expanded={open}
            aria-controls={optionsId}
            onChange={(event) => toggleOpen(event.target.checked)}
          />
        </label>
      </div>
      {open && (
        <div id={optionsId} className="house-rules__options">
          <div className="new-tournament-form__switches">
            <label className="tournament-rule tournament-rule--kills">
              <span className="tournament-rule__copy">
                <Swords aria-hidden />
                <strong>{i18n.t('app.common.kills')}</strong>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={value.tracksKills}
                onChange={(event) => set({ tracksKills: event.target.checked })}
              />
            </label>
            <label className="tournament-rule tournament-rule--first-blood">
              <span className="tournament-rule__copy">
                <Droplets aria-hidden />
                <strong>{i18n.t('app.common.firstBlood')}</strong>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={value.tracksFirstBlood}
                onChange={(event) => set({ tracksFirstBlood: event.target.checked })}
              />
            </label>
          </div>
          <div className={`house-rule${value.tracksWinMethod ? ' is-open' : ''}`}>
            <div className="new-tournament-form__switches house-rule__head">
              <label className="tournament-rule tournament-rule--win-method">
                <span className="tournament-rule__copy">
                  <Trophy aria-hidden />
                  <span>
                    <strong>{i18n.t('app.winMethods.title')}</strong>
                    <small>{i18n.t('app.winMethods.help')}</small>
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={value.tracksWinMethod}
                  aria-expanded={value.tracksWinMethod}
                  aria-controls={winMethodsId}
                  onChange={(event) => set({ tracksWinMethod: event.target.checked })}
                />
              </label>
            </div>
            {value.tracksWinMethod && (
              <fieldset id={winMethodsId} className="house-rule__body">
                <legend>{i18n.t('app.winMethods.options')}</legend>
                <div className="win-method-chips">
                  {WIN_METHODS.map((method) => {
                    const Icon = winMethodIcons[method];
                    const on = value.winMethods.includes(method);
                    return (
                      <label key={method} className={`win-method-chip${on ? ' is-selected' : ''}`}>
                        <input
                          className="sr-only"
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleMethod(method)}
                        />
                        <Icon aria-hidden />
                        {i18n.t(`app.winMethods.${method}`)}
                      </label>
                    );
                  })}
                </div>
                <p>{i18n.t('app.winMethods.optionsNote')}</p>
              </fieldset>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
