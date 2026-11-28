import { useId, useRef, useState } from 'react';
import { Droplets, Gauge, ScrollText, Swords, Trophy } from 'lucide-react';
import { WIN_METHODS, type WinMethod } from '@/domain/winMethods';
import {
  BRACKETS,
  DEFAULT_BRACKET,
  RULE_TAGS,
  type Bracket,
  type RuleTag,
} from '@/domain/tournamentRules';
import { winMethodIcons } from '@/features/tournaments/components/winMethodIcons';
import { ruleTagIcons } from '@/features/tournaments/components/ruleTagIcons';
import i18n from '@/i18n';

export type HouseRules = {
  tracksKills: boolean;
  tracksFirstBlood: boolean;
  tracksWinMethod: boolean;
  winMethods: WinMethod[];
  /** Informativas: se muestran en la página del torneo. `null`: sin límite de bracket. */
  maxBracket: Bracket | null;
  ruleTags: RuleTag[];
};

const DEFAULT_RULES: HouseRules = {
  tracksKills: true,
  tracksFirstBlood: false,
  tracksWinMethod: false,
  winMethods: [...WIN_METHODS],
  maxBracket: null,
  ruleTags: [],
};

const isActive = (rules: HouseRules) =>
  rules.tracksKills ||
  rules.tracksFirstBlood ||
  rules.tracksWinMethod ||
  rules.maxBracket !== null ||
  rules.ruleTags.length > 0;

/**
 * "Reglas de la casa": un interruptor maestro que despliega lo que se anota en cada mesa y,
 * debajo, las reglas informativas de la página del torneo (bracket máximo y etiquetas).
 * Apagado, solo cuentan puntos y resultado; al volver a encenderlo recupera lo que había.
 * Lo usan Crear torneo y Configuración.
 */
export function HouseRulesFields({
  value,
  onChange,
  showTournamentRules = true,
}: {
  value: HouseRules;
  onChange: (next: HouseRules) => void;
  /** Sin página pública (modo prueba), el bracket y las etiquetas no tienen dónde verse. */
  showTournamentRules?: boolean;
}) {
  const id = useId();
  const optionsId = `${id}-options`;
  const winMethodsId = `${id}-win-methods`;
  const bracketId = `${id}-bracket`;
  const [open, setOpen] = useState(isActive(value));
  const remembered = useRef<HouseRules>(isActive(value) ? value : DEFAULT_RULES);
  const set = (patch: Partial<HouseRules>) => onChange({ ...value, ...patch });

  const toggleOpen = (next: boolean) => {
    setOpen(next);
    if (next) {
      onChange(isActive(remembered.current) ? remembered.current : DEFAULT_RULES);
      return;
    }
    remembered.current = value;
    onChange({
      ...value,
      tracksKills: false,
      tracksFirstBlood: false,
      tracksWinMethod: false,
      maxBracket: null,
      ruleTags: [],
    });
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
  const toggleTag = (tag: RuleTag, on: boolean) =>
    set({
      ruleTags: RULE_TAGS.filter((item) => (item === tag ? on : value.ruleTags.includes(item))),
    });

  const active = [
    value.tracksKills && i18n.t('app.common.kills'),
    value.tracksFirstBlood && i18n.t('app.common.firstBlood'),
    value.tracksWinMethod && i18n.t('app.winMethods.title'),
    value.maxBracket && i18n.t('app.tournamentRules.bracketLabel', { bracket: value.maxBracket }),
    ...value.ruleTags.map((tag) => i18n.t(`app.tournamentRules.${tag}`)),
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

          {showTournamentRules && (
            <>
              <p className="house-rules__group">{i18n.t('app.tournamentRules.group')}</p>
              <div className={`house-rule house-rule--info${value.maxBracket ? ' is-open' : ''}`}>
                <div className="new-tournament-form__switches house-rule__head">
                  <label className="tournament-rule tournament-rule--info">
                    <span className="tournament-rule__copy">
                      <Gauge aria-hidden />
                      <span>
                        <strong>{i18n.t('app.tournamentRules.bracket')}</strong>
                        <small>{i18n.t('app.tournamentRules.bracketHelp')}</small>
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={value.maxBracket !== null}
                      aria-expanded={value.maxBracket !== null}
                      aria-controls={bracketId}
                      onChange={(event) =>
                        set({ maxBracket: event.target.checked ? DEFAULT_BRACKET : null })
                      }
                    />
                  </label>
                </div>
                {value.maxBracket && (
                  <fieldset id={bracketId} className="house-rule__body">
                    <legend>{i18n.t('app.tournamentRules.bracketPick')}</legend>
                    <div className="bracket-picker__options">
                      {BRACKETS.map((bracket) => (
                        <label
                          key={bracket}
                          className={`bracket-picker__option${
                            value.maxBracket === bracket ? ' is-selected' : ''
                          }`}
                          title={i18n.t(`app.tournamentRules.names.${bracket}`)}
                        >
                          <input
                            className="sr-only"
                            type="radio"
                            name={bracketId}
                            checked={value.maxBracket === bracket}
                            onChange={() => set({ maxBracket: bracket })}
                          />
                          {bracket}
                        </label>
                      ))}
                    </div>
                    <p>
                      <strong>
                        {i18n.t('app.tournamentRules.bracketLabel', { bracket: value.maxBracket })}{' '}
                        · {i18n.t(`app.tournamentRules.names.${value.maxBracket}`)}
                      </strong>{' '}
                      {i18n.t(`app.tournamentRules.descriptions.${value.maxBracket}`)}
                    </p>
                  </fieldset>
                )}
              </div>
              <div className="new-tournament-form__switches house-rules__info">
                {RULE_TAGS.map((tag) => {
                  const Icon = ruleTagIcons[tag];
                  return (
                    <label key={tag} className="tournament-rule tournament-rule--info">
                      <span className="tournament-rule__copy">
                        <Icon aria-hidden />
                        <strong>{i18n.t(`app.tournamentRules.${tag}`)}</strong>
                      </span>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={value.ruleTags.includes(tag)}
                        onChange={(event) => toggleTag(tag, event.target.checked)}
                      />
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
