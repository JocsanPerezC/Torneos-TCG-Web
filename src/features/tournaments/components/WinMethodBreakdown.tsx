import { useTranslation } from 'react-i18next';
import { formatDuration } from '@/domain/timing';
import type { WinMethodCount } from '@/domain/winMethods';
import { winMethodIcons } from '@/features/tournaments/components/winMethodIcons';

/**
 * Victorias por forma como barras: la más usada llena la fila y las demás en proporción.
 * Lo usan la bitácora del torneo y las estadísticas del organizador y del jugador.
 */
export function WinMethodBreakdown({ methods }: { methods: WinMethodCount[] }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...methods.map((count) => count.wins));
  return (
    <ul className="win-method-bars">
      {methods.map(({ method, wins, averageSeconds }) => {
        const Icon = winMethodIcons[method];
        return (
          <li key={method}>
            <span className="win-method-bars__label">
              <Icon aria-hidden="true" />
              {t(`app.winMethods.${method}`)}
            </span>
            <span className="win-method-bars__track" aria-hidden="true">
              <span style={{ width: `${(wins / max) * 100}%` }} />
            </span>
            <strong>
              {wins}
              <span className="sr-only"> {t('app.winMethods.winsUnit', { count: wins })}</span>
            </strong>
            <small>
              {averageSeconds === undefined
                ? '—'
                : t('app.winMethods.average', { time: formatDuration(averageSeconds * 1000) })}
            </small>
          </li>
        );
      })}
    </ul>
  );
}
