import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Biohazard, Castle, Crown, Gem, Skull, Swords } from 'lucide-react';
import { TAX_STEP, highestCommanderDamage, outReason, type SeatState } from '@/domain/lifeCounter';
import { OUT_LABEL, SEAT_COLORS, seatName, seatRotation } from '@/features/counter/seats';

const HOLD_DELAY = 450;

/** Un asiento: vida, marcas y las mitades − y + (mantener presionado suma o resta de a 10). */
export function Seat({
  index,
  players,
  seat,
  startingLife,
  monarch,
  initiative,
  highlighted,
  landed,
  onChange,
  onOpen,
}: {
  index: number;
  players: number;
  seat: SeatState;
  startingLife: number;
  monarch: boolean;
  initiative: boolean;
  highlighted: boolean;
  /** Cambia cuando la ruleta de "¿Quién empieza?" se detiene en este asiento. */
  landed: number;
  onChange: (delta: number) => void;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const [recent, setRecent] = useState(0);
  const recentTimer = useRef<number>(undefined);
  const holdTimer = useRef<number>(undefined);
  const held = useRef(false);
  const rotation = seatRotation(index, players);
  const spansRow = players > 2 && players % 2 === 1 && index === players - 1;
  const life = seat.life;
  const out = outReason(seat);
  const damage = highestCommanderDamage(seat);
  const tax = (seat.casts[0] + seat.casts[1]) * TAX_STEP;

  useEffect(
    () => () => {
      window.clearTimeout(recentTimer.current);
      window.clearInterval(holdTimer.current);
    },
    [],
  );

  const apply = (delta: number) => {
    onChange(delta);
    setRecent((value) => value + delta);
    window.clearTimeout(recentTimer.current);
    recentTimer.current = window.setTimeout(() => setRecent(0), 1600);
  };

  // Tocar suma o resta 1; mantener presionado suma o resta de a 10.
  const press = (sign: 1 | -1) => ({
    onPointerDown: () => {
      held.current = false;
      holdTimer.current = window.setTimeout(() => {
        held.current = true;
        apply(sign * 10);
        holdTimer.current = window.setInterval(() => apply(sign * 10), 600);
      }, HOLD_DELAY);
    },
    onPointerUp: () => window.clearInterval(holdTimer.current),
    onPointerLeave: () => window.clearInterval(holdTimer.current),
    onPointerCancel: () => window.clearInterval(holdTimer.current),
    onClick: () => {
      window.clearInterval(holdTimer.current);
      if (!held.current) apply(sign);
      held.current = false;
    },
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  });

  const name = seatName(seat, index, t);
  // Monarca, iniciativa, veneno, daño de comandante e impuesto: solo lo que está en juego.
  const marks = [
    monarch && { key: 'monarch', icon: <Crown />, label: t('app.counter.monarch'), value: '' },
    initiative && {
      key: 'initiative',
      icon: <Castle />,
      label: t('app.counter.initiative'),
      value: '',
    },
    seat.poison > 0 && {
      key: 'poison',
      icon: <Biohazard />,
      label: t('app.counter.markPoison', { count: seat.poison }),
      value: String(seat.poison),
    },
    damage > 0 && {
      key: 'damage',
      icon: <Swords />,
      label: t('app.counter.markDamage', { count: damage }),
      value: String(damage),
    },
    tax > 0 && {
      key: 'tax',
      icon: <Gem />,
      label: t('app.counter.markTax', { mana: tax }),
      value: `+${tax}`,
    },
  ].filter((mark) => mark !== false);
  return (
    <section
      key={landed ? `landed-${landed}` : undefined}
      className={`counter-seat counter-seat--${SEAT_COLORS[index]}${out ? ' is-out' : ''}${highlighted ? ' is-highlighted' : ''}${landed ? ' is-chosen' : ''}`}
      style={{ gridColumn: spansRow ? '1 / -1' : undefined } as CSSProperties}
      aria-label={name}
    >
      <div
        className={`counter-seat__face${rotation % 180 ? ' is-sideways' : ''}`}
        style={{ '--seat-rotation': `${rotation}deg` } as CSSProperties}
      >
        <button
          type="button"
          className="counter-seat__half is-minus"
          aria-label={t('app.counter.lose', { name })}
          {...press(-1)}
        >
          <span aria-hidden="true">−</span>
        </button>
        <div className="counter-seat__life" aria-live="polite">
          {/* El nombre abre los contadores del asiento (daño de comandante, veneno, impuesto). */}
          <button
            type="button"
            className="counter-seat__name"
            aria-label={t('app.counter.openSeat', { name })}
            onClick={onOpen}
          >
            {name}
          </button>
          <strong>{life}</strong>
          {out ? (
            <Skull aria-label={t(OUT_LABEL[out])} className="counter-seat__skull" />
          ) : (
            recent !== 0 && (
              <em className={recent > 0 ? 'is-gain' : 'is-loss'}>
                {recent > 0 ? `+${recent}` : recent}
              </em>
            )
          )}
          {life > startingLife && <small aria-hidden="true">▲</small>}
          {marks.length > 0 && (
            <ul className="counter-seat__marks">
              {marks.map((mark) => (
                <li key={mark.key} aria-label={mark.label} title={mark.label}>
                  {mark.icon}
                  {mark.value && <span aria-hidden="true">{mark.value}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className="counter-seat__half is-plus"
          aria-label={t('app.counter.gain', { name })}
          {...press(1)}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </section>
  );
}
