import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus } from 'lucide-react';
import { tableSizes } from '@/domain/tableSizes';
import { Flip, gsap, prefersReducedMotion } from '@/lib/appearance/gsap';

const NAMES = [
  'Lina',
  'Marco',
  'Sofía',
  'Tomás',
  'Ana',
  'Diego',
  'Elena',
  'Pablo',
  'Vale',
  'Andrés',
  'Caro',
  'Luis',
  'Mafe',
  'Javi',
  'Nati',
  'Rodri',
  'Pau',
  'Kevin',
  'Dani',
  'Fer',
  'Gabi',
  'Isa',
  'Memo',
  'Sami',
];
const COLORS = ['blue', 'green', 'violet', 'red', 'yellow'];
const MIN = 3;
const MAX = NAMES.length;

/** Reparte jugadores en mesas de 3 a 5 con la misma regla que usa la app al generar rondas. */
export function PodPlanner() {
  const { t, i18n } = useTranslation();
  const [count, setCount] = useState(13);
  const tablesRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const sizes = tableSizes(count);
  const groups = [...new Set(sizes)].map((size) => ({
    size,
    count: sizes.filter((item) => item === size).length,
  }));
  const summary =
    sizes.length === 1
      ? t('landing.pods.single', { size: sizes[0] })
      : groups.length === 1
        ? t('landing.pods.equal', { count: sizes.length, size: sizes[0] })
        : t('landing.pods.mixed', {
            count: sizes.length,
            groups: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
              groups.map((group) => t('landing.pods.group', group)),
            ),
          });

  const change = (next: number) => {
    const value = Math.min(MAX, Math.max(MIN, next));
    if (value === count) return;
    if (tablesRef.current && !prefersReducedMotion())
      flipState.current = Flip.getState(
        Array.from(tablesRef.current.querySelectorAll('.pod-planner__token, .pod-planner__table')),
      );
    setCount(value);
  };

  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, {
      duration: 0.5,
      ease: 'power2.inOut',
      absolute: true,
      nested: true,
      // Fichas y mesas nuevas: entran desde su lugar, sin recorrido.
      onEnter: (elements) =>
        gsap.fromTo(
          elements,
          { autoAlpha: 0, scale: 0.6 },
          { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(1.8)' },
        ),
    });
    flipState.current = null;
  }, [count]);

  // Primer asiento de cada mesa: los nombres se reparten en orden.
  const firstSeats = sizes.map((_, index) => sizes.slice(0, index).reduce((a, b) => a + b, 0));
  return (
    <section className="pod-planner" aria-labelledby="pod-planner-title">
      <div className="pod-planner__inner">
        <header className="pod-planner__copy">
          <h2 id="pod-planner-title">{t('landing.pods.title')}</h2>
          <p>{t('landing.pods.description')}</p>
          <div className="pod-planner__control">
            <button
              type="button"
              className="pod-planner__step"
              aria-label={t('landing.pods.fewer')}
              disabled={count <= MIN}
              onClick={() => change(count - 1)}
            >
              <Minus aria-hidden="true" />
            </button>
            <p className="pod-planner__count">
              <output htmlFor="pod-planner-range">{count}</output>
              <span>{t('landing.pods.players')}</span>
            </p>
            <button
              type="button"
              className="pod-planner__step"
              aria-label={t('landing.pods.more')}
              disabled={count >= MAX}
              onClick={() => change(count + 1)}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>
          <input
            id="pod-planner-range"
            className="pod-planner__range"
            type="range"
            min={MIN}
            max={MAX}
            value={count}
            aria-label={t('landing.pods.players')}
            onChange={(event) => change(Number(event.target.value))}
          />
          <p className="pod-planner__summary" aria-live="polite">
            {summary}
          </p>
          <p className="pod-planner__note">{t('landing.pods.note')}</p>
        </header>
        <div ref={tablesRef} className="pod-planner__tables" aria-hidden="true">
          {sizes.map((size, tableIndex) => (
            <div
              className="pod-planner__table"
              key={tableIndex}
              data-flip-id={`table-${tableIndex}`}
            >
              <p>
                {t('landing.pods.table', { number: tableIndex + 1 })} <span>· {size}</span>
              </p>
              <ul>
                {Array.from({ length: size }, (_, seatIndex) => {
                  const index = firstSeats[tableIndex] + seatIndex;
                  return (
                    <li
                      key={NAMES[index]}
                      className="pod-planner__token"
                      data-flip-id={NAMES[index]}
                    >
                      <span className={`night-token night-token--${COLORS[index % COLORS.length]}`}>
                        {NAMES[index][0]}
                      </span>
                      {NAMES[index]}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
