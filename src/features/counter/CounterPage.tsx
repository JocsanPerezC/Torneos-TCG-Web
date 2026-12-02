import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Biohazard,
  Castle,
  Coins,
  Crown,
  Dices,
  Gem,
  Maximize,
  Minimize,
  RotateCcw,
  Settings2,
  Skull,
  Swords,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { prefersReducedMotion } from '@/lib/appearance/motion';
import {
  COMMANDER_DAMAGE_LIMIT,
  LIFE_OPTIONS,
  PLAYER_OPTIONS,
  POISON_LIMIT,
  SEAT_NAME_LIMIT,
  TAX_STEP,
  changeCasts,
  changeCommanderDamage,
  changeLife,
  changePoison,
  freshCounter,
  highestCommanderDamage,
  outReason,
  renameSeat,
  restoreCounter,
  setPartner,
  toggleHolder,
  type CounterState,
  type OutReason,
  type SeatState,
} from '@/domain/lifeCounter';

const STORAGE_KEY = 'torneos-tcg.counter';
const SEAT_COLORS = ['blue', 'red', 'green', 'violet', 'orange', 'teal'] as const;
const HOLD_DELAY = 450;

type ToolKind = 'die' | 'coin' | 'first';
type ToolResult = { label: string; value: string; kind: ToolKind; rolling: boolean; id: number };

function loadState(): CounterState {
  try {
    const saved = restoreCounter(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
    if (saved) return saved;
  } catch {
    // Sin almacenamiento disponible: se empieza una partida nueva.
  }
  return freshCounter(4, 40);
}

const seatName = (
  seat: SeatState | undefined,
  index: number,
  t: (key: string, options?: Record<string, unknown>) => string,
) => seat?.name ?? t('app.counter.player', { number: index + 1 });

/**
 * Pantalla completa del navegador (Android y computadoras; Safari de iPhone no la permite para
 * páginas). Mientras dura, se fija la orientación vertical para que el tablero no gire.
 */
function useFullscreen() {
  const supported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      // Al salir del contador, la app vuelve a su tamaño normal.
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);
  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: 'portrait') => Promise<void>;
      };
      await orientation.lock?.('portrait').catch(() => undefined);
    } catch {
      // El navegador puede negarlo; el contador sigue igual.
    }
  };
  return { supported, active, toggle };
}

const OUT_LABEL: Record<OutReason, string> = {
  life: 'app.counter.outLife',
  poison: 'app.counter.outPoison',
  commander: 'app.counter.outCommander',
};

/**
 * Giro de cada asiento para que mire a su jugador con el teléfono en el centro de la mesa.
 * Con 2 jugadores quedan enfrentados; con más, en dos columnas laterales y, si sobra uno,
 * en la cabecera inferior.
 */
function seatRotation(index: number, players: number) {
  if (players === 2) return index === 0 ? 180 : 0;
  if (players % 2 === 1 && index === players - 1) return 0;
  return index % 2 === 0 ? 90 : 270;
}

function random(max: number) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] % max) + 1;
}

const SPIN_DURATION = 1000;

/** Pausas de una ruleta que arranca rápido y frena al final; siempre suman 1 segundo. */
function spinDelays(steps: number) {
  const weights = Array.from({ length: steps }, (_, step) => 1 + (step / steps) ** 2.4 * 6);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => (weight / total) * SPIN_DURATION);
}

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const request = async () => {
      try {
        if (document.visibilityState === 'visible' && 'wakeLock' in navigator)
          lock = await navigator.wakeLock.request('screen');
      } catch {
        // El navegador puede negarlo (batería baja, sin permiso); el contador sigue funcionando.
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => undefined);
    };
  }, []);
}

function Seat({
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
function SeatPanel({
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

export function CounterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [state, setState] = useState(loadState);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [result, setResult] = useState<ToolResult>();
  const [firstPlayer, setFirstPlayer] = useState<number>();
  const [rolling, setRolling] = useState(false);
  const [landed, setLanded] = useState(0);
  const [openSeat, setOpenSeat] = useState<number>();
  const fullscreen = useFullscreen();
  const animationTimer = useRef<number>(undefined);
  useWakeLock();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Sin almacenamiento, la partida vive solo mientras la pantalla siga abierta.
    }
  }, [state]);

  const restart = (players = state.players, startingLife = state.startingLife) => {
    stopAnimation();
    // Los nombres de la mesa se conservan al reiniciar o cambiar la cantidad de jugadores.
    setState(
      freshCounter(
        players,
        startingLife,
        state.seats.map((seat) => seat.name),
      ),
    );
    setFirstPlayer(undefined);
    setResult(undefined);
  };
  const change = (index: number, delta: number) =>
    setState((current) => changeLife(current, index, delta));
  const stopAnimation = () => {
    window.clearTimeout(animationTimer.current);
    setRolling(false);
  };
  useEffect(() => () => window.clearTimeout(animationTimer.current), []);

  // Recorre valores al azar con pausas crecientes y termina en el resultado real.
  const animate = (steps: number, frame: (step: number) => void, done: () => void) => {
    window.clearTimeout(animationTimer.current);
    if (prefersReducedMotion()) {
      done();
      return;
    }
    setRolling(true);
    const delays = spinDelays(steps);
    const tick = (step: number) => {
      if (step === steps) {
        setRolling(false);
        done();
        return;
      }
      frame(step);
      animationTimer.current = window.setTimeout(() => tick(step + 1), delays[step]);
    };
    tick(0);
  };

  const showResult = (label: string, kind: ToolKind, value: string, rollingFrame: boolean) =>
    setResult((current) => ({
      label,
      kind,
      value,
      rolling: rollingFrame,
      id: rollingFrame ? (current?.id ?? 0) : (current?.id ?? 0) + 1,
    }));

  const roll = (sides: number) => {
    const label = t('app.counter.die', { sides });
    const value = String(random(sides));
    animate(
      12,
      () => showResult(label, 'die', String(random(sides)), true),
      () => showResult(label, 'die', value, false),
    );
  };
  const flip = () => {
    const label = t('app.counter.coin');
    const faces = [t('app.counter.heads'), t('app.counter.tails')];
    const value = faces[random(2) - 1];
    animate(
      10,
      (step) => showResult(label, 'coin', faces[step % 2], true),
      () => showResult(label, 'coin', value, false),
    );
  };
  // Se cierra el panel y un resaltado recorre los asientos como una ruleta.
  const chooseFirst = () => {
    const seat = random(state.players) - 1;
    // Dos vueltas completas y el último paso cae justo en el asiento elegido.
    const steps = state.players * 2 + seat + 1;
    setToolsOpen(false);
    setResult(undefined);
    animate(
      steps,
      (step) => setFirstPlayer(step % state.players),
      () => {
        setFirstPlayer(seat);
        setLanded((value) => value + 1);
        showResult(
          t('app.counter.firstPlayer'),
          'first',
          seatName(state.seats[seat], seat, t),
          false,
        );
      },
    );
  };

  return (
    <div className="counter-page">
      <h1 className="sr-only">{t('app.shell.counter')}</h1>
      <p className="sr-only" aria-live="polite">
        {result?.kind === 'first' && !rolling ? `${result.label}: ${result.value}` : ''}
      </p>

      <div
        className={`counter-board counter-board--${state.players}`}
        style={
          { '--rows': state.players === 2 ? 2 : Math.ceil(state.players / 2) } as CSSProperties
        }
      >
        {state.seats.map((seat, index) => (
          <Seat
            key={index}
            index={index}
            players={state.players}
            seat={seat}
            startingLife={state.startingLife}
            monarch={state.monarch === index}
            initiative={state.initiative === index}
            highlighted={firstPlayer === index}
            landed={firstPlayer === index && !rolling ? landed : 0}
            onChange={(delta) => change(index, delta)}
            onOpen={() => setOpenSeat(index)}
          />
        ))}
        <button
          type="button"
          className="counter-board__hub"
          aria-label={t('app.counter.tools')}
          onClick={() => setToolsOpen(true)}
        >
          <Settings2 aria-hidden="true" />
        </button>
      </div>

      {openSeat !== undefined && (
        <SeatPanel
          index={openSeat}
          state={state}
          onUpdate={(next) => setState(next)}
          onClose={() => setOpenSeat(undefined)}
        />
      )}

      {toolsOpen && (
        <Modal
          title={t('app.counter.tools')}
          onClose={() => setToolsOpen(false)}
          dialogClassName="counter-tools"
        >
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
            <button type="button" disabled={rolling} onClick={() => roll(6)}>
              <Dices aria-hidden="true" />
              {t('app.counter.die', { sides: 6 })}
            </button>
            <button type="button" disabled={rolling} onClick={() => roll(20)}>
              <Dices aria-hidden="true" />
              {t('app.counter.die', { sides: 20 })}
            </button>
            <button type="button" disabled={rolling} onClick={flip}>
              <Coins aria-hidden="true" />
              {t('app.counter.coin')}
            </button>
            <button type="button" disabled={rolling} onClick={chooseFirst}>
              <Crown aria-hidden="true" />
              {t('app.counter.firstPlayer')}
            </button>
          </div>

          <fieldset className="counter-tools__option">
            <legend>{t('app.counter.players')}</legend>
            <div>
              {PLAYER_OPTIONS.map((players) => (
                <button
                  type="button"
                  key={players}
                  aria-pressed={state.players === players}
                  onClick={() => restart(players)}
                >
                  {players}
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
                  aria-pressed={state.startingLife === life}
                  onClick={() => restart(state.players, life)}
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
              restart();
              setToolsOpen(false);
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
                setToolsOpen(false);
              }}
            >
              {fullscreen.active ? (
                <Minimize aria-hidden="true" />
              ) : (
                <Maximize aria-hidden="true" />
              )}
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
      )}
    </div>
  );
}
