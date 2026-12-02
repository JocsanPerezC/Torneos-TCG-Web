import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings2 } from 'lucide-react';
import { prefersReducedMotion } from '@/lib/appearance/motion';
import { changeLife, freshCounter, restoreCounter, type CounterState } from '@/domain/lifeCounter';
import { random, spinDelays } from '@/features/counter/chance';
import { useFullscreen, useWakeLock } from '@/features/counter/screen';
import { seatName } from '@/features/counter/seats';
import {
  CounterTools,
  type ToolKind,
  type ToolResult,
} from '@/features/counter/components/CounterTools';
import { Seat } from '@/features/counter/components/Seat';
import { SeatPanel } from '@/features/counter/components/SeatPanel';

const STORAGE_KEY = 'torneos-tcg.counter';

function loadState(): CounterState {
  try {
    const saved = restoreCounter(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
    if (saved) return saved;
  } catch {
    // Sin almacenamiento disponible: se empieza una partida nueva.
  }
  return freshCounter(4, 40);
}

/** Contador de vidas para la mesa: el teléfono va en el centro y cada asiento mira a su jugador. */
export function CounterPage() {
  const { t } = useTranslation();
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
        <CounterTools
          players={state.players}
          startingLife={state.startingLife}
          result={result}
          rolling={rolling}
          fullscreen={fullscreen}
          onRoll={roll}
          onFlip={flip}
          onChooseFirst={chooseFirst}
          onRestart={restart}
          onClose={() => setToolsOpen(false)}
        />
      )}
    </div>
  );
}
