import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Castle, Crown } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import {
  COMMANDER_DAMAGE_LIMIT,
  POISON_LIMIT,
  SEAT_NAME_LIMIT,
  TAX_STEP,
  changeCasts,
  changeCommanderDamage,
  changePoison,
  outReason,
  renameSeat,
  setPartner,
  toggleHolder,
  type CounterState,
} from '@/domain/lifeCounter';
import { OUT_LABEL, seatName } from '@/features/counter/seats';

/** Fila con un número y sus botones − y +. */
function Stepper({
  label,
  value,
  detail,
  danger,
  onChange,
}: {
  label: string;
  value: number;
  detail?: string;
  danger?: boolean;
  onChange: (delta: number) => void;
}) {
  const { t } = useTranslation();
  const name = detail ? `${label} · ${detail}` : label;
  return (
    <div className={`counter-stepper${danger ? ' is-danger' : ''}`}>
      <span className="counter-stepper__label">
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <button
        type="button"
        aria-label={t('app.counter.decrease', { label: name })}
        disabled={value <= 0}
        onClick={() => onChange(-1)}
      >
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        aria-label={t('app.counter.increase', { label: name })}
        onClick={() => onChange(1)}
      >
        +
      </button>
    </div>
  );
}

/** Contadores de un asiento: marcas, daño de comandante recibido, veneno e impuesto. */
export function SeatPanel({
  index,
  state,
  onUpdate,
  onClose,
}: {
  index: number;
  state: CounterState;
  onUpdate: (next: (current: CounterState) => CounterState) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const seat = state.seats[index];
  const name = (seatIndex: number) => seatName(state.seats[seatIndex], seatIndex, t);
  // Borrador propio: así se pueden escribir espacios entre palabras aunque el nombre se guarde limpio.
  const [draft, setDraft] = useState(seat.name ?? '');
  const out = outReason(seat);
  const commanders = (partner: boolean): (0 | 1)[] => (partner ? [0, 1] : [0]);
  const tokens = [
    { token: 'monarch' as const, icon: <Crown aria-hidden="true" /> },
    { token: 'initiative' as const, icon: <Castle aria-hidden="true" /> },
  ];
  return (
    <Modal
      title={name(index)}
      description={out ? t(OUT_LABEL[out]) : undefined}
      onClose={onClose}
      dialogClassName="counter-panel"
    >
      <label className="counter-panel__name">
        {t('app.counter.nameLabel')}
        <input
          value={draft}
          maxLength={SEAT_NAME_LIMIT}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={t('app.counter.player', { number: index + 1 })}
          onChange={(event) => {
            setDraft(event.target.value);
            onUpdate((current) => renameSeat(current, index, event.target.value));
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </label>
      <div className="counter-panel__marks" role="group" aria-label={t('app.counter.marks')}>
        {tokens.map(({ token, icon }) => (
          <button
            type="button"
            key={token}
            aria-pressed={state[token] === index}
            onClick={() => onUpdate((current) => toggleHolder(current, token, index))}
          >
            {icon}
            {t(`app.counter.${token}`)}
          </button>
        ))}
      </div>

      <section className="counter-panel__group">
        <h3>{t('app.counter.commanderDamage')}</h3>
        {state.seats.map((rival, from) =>
          from === index
            ? null
            : commanders(rival.partner).map((commander) => (
                <Stepper
                  key={`${from}-${commander}`}
                  label={t('app.counter.fromPlayer', { name: name(from) })}
                  detail={
                    rival.partner
                      ? t('app.counter.commanderNumber', { number: commander + 1 })
                      : undefined
                  }
                  value={seat.damage[from][commander]}
                  danger={seat.damage[from][commander] >= COMMANDER_DAMAGE_LIMIT}
                  onChange={(delta) =>
                    onUpdate((current) =>
                      changeCommanderDamage(current, index, from, commander, delta),
                    )
                  }
                />
              )),
        )}
      </section>

      <section className="counter-panel__group">
        <h3>{t('app.counter.poison')}</h3>
        <Stepper
          label={t('app.counter.poisonCounters')}
          value={seat.poison}
          danger={seat.poison >= POISON_LIMIT}
          onChange={(delta) => onUpdate((current) => changePoison(current, index, delta))}
        />
      </section>

      <section className="counter-panel__group">
        <h3>{t('app.counter.tax')}</h3>
        {commanders(seat.partner).map((commander) => (
          <Stepper
            key={commander}
            label={
              seat.partner
                ? t('app.counter.commanderNumber', { number: commander + 1 })
                : t('app.counter.commander')
            }
            detail={t('app.counter.taxValue', { mana: seat.casts[commander] * TAX_STEP })}
            value={seat.casts[commander]}
            onChange={(delta) =>
              onUpdate((current) => changeCasts(current, index, commander, delta))
            }
          />
        ))}
        {/* Mismo interruptor que las reglas de la casa. */}
        <div className="new-tournament-form__switches counter-panel__partner">
          <label>
            <span className="counter-panel__partner-copy">
              <strong>{t('app.counter.partner')}</strong>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={seat.partner}
              onChange={(event) =>
                onUpdate((current) => setPartner(current, index, event.target.checked))
              }
            />
          </label>
        </div>
      </section>
    </Modal>
  );
}
