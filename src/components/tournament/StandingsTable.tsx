import { Fragment, useId, useState, type ReactNode } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { PlayerDeckTag } from '@/components/decks/PlayerDeckTag';
import { Avatar } from '@/components/ui/Avatar';
import { formatDuration } from '@/domain/timing';
import type { Standing } from '@/domain/types';
import i18n from '@/i18n';

/** Ayuda de una columna: se abre tocando o con el teclado, no solo al pasar el mouse. */
function ColumnHelp({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className="column-help"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        className="app-help column-help__button"
        aria-label={i18n.t('app.tournament.columnHelp', { label })}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <Info aria-hidden />
      </button>
      {open && (
        <span id={id} role="note" className="column-help__popover">
          {text}
        </span>
      )}
    </span>
  );
}

function Heading({ label, help }: { label: string; help?: string }) {
  return (
    <span>
      {label}
      {help && <ColumnHelp label={label} text={help} />}
    </span>
  );
}

const percent = (value: number) => `${Math.round(value)}%`;
const record = (row: Standing) => `${row.wins}-${row.losses}-${row.draws}`;

/**
 * Tabla de clasificación de la app y de la vista pública. En celular quedan puesto, jugador y
 * puntos; el resto se abre por jugador.
 */
export function StandingsTable({
  rows,
  tracksKills,
  tracksFirstBlood,
  movedRankIds = [],
  youId,
  className = '',
}: {
  rows: Standing[];
  tracksKills: boolean;
  tracksFirstBlood: boolean;
  movedRankIds?: string[];
  /** Jugador con sesión: su fila se marca con "Tú". */
  youId?: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const baseId = useId();
  const opponentHelp = i18n.t(
    tracksKills ? 'app.tournament.opponentHelp' : 'app.tournament.opponentHelpWithoutKills',
  );
  // Columnas que en celular pasan al detalle de cada jugador.
  const extras = (row: Standing) =>
    [
      [i18n.t('app.tournament.record'), record(row)],
      [i18n.t('app.common.winRate'), percent(row.winRate)],
      tracksKills ? [i18n.t('app.common.kills'), String(row.kills)] : undefined,
      tracksFirstBlood ? [i18n.t('app.common.firstBlood'), String(row.firstBloods)] : undefined,
      [i18n.t('app.tournament.opponentStrength'), row.opponentStrength.toFixed(1)],
      [
        i18n.t('app.tournament.averageWinTime'),
        row.averageWinTime !== undefined ? formatDuration(row.averageWinTime) : '—',
      ],
      [i18n.t('app.tournament.rounds'), String(row.roundsPlayed)],
    ].filter((item): item is [string, string] => Boolean(item));
  // #, jugador, puntos, récord, win rate, fuerza, victoria prom., rondas y el botón de detalle.
  const columnCount = 9 + (tracksKills ? 1 : 0) + (tracksFirstBlood ? 1 : 0);
  const extra = (content: ReactNode) => <td className="standings-table__extra">{content}</td>;
  const extraHead = (content: ReactNode) => (
    <th className="standings-table__extra" scope="col">
      {content}
    </th>
  );
  return (
    <div className={`standings-table ${className}`}>
      <table>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">{i18n.t('app.common.name')}</th>
            <th scope="col">{i18n.t('app.common.points')}</th>
            {extraHead(
              <Heading
                label={i18n.t('app.tournament.record')}
                help={i18n.t('app.tournament.recordHelp')}
              />,
            )}
            {extraHead(
              <Heading
                label={i18n.t('app.common.winRate')}
                help={i18n.t('app.common.winRateHelp')}
              />,
            )}
            {tracksKills && extraHead(i18n.t('app.common.kills'))}
            {tracksFirstBlood && extraHead(i18n.t('app.common.firstBlood'))}
            {extraHead(
              <Heading label={i18n.t('app.tournament.opponentStrength')} help={opponentHelp} />,
            )}
            {extraHead(
              <Heading
                label={i18n.t('app.tournament.averageWinTime')}
                help={i18n.t('app.tournament.averageWinTimeHelp')}
              />,
            )}
            {extraHead(i18n.t('app.tournament.rounds'))}
            <th scope="col" className="standings-table__toggle">
              <span className="sr-only">{i18n.t('app.tournament.details')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const open = expanded.includes(row.player.id);
            const moreId = `${baseId}-${row.player.id}`;
            const isYou = row.player.id === youId;
            return (
              <Fragment key={row.player.id}>
                <tr
                  className={[
                    row.rank <= 3 ? `is-podium is-podium--${row.rank}` : '',
                    movedRankIds.includes(row.player.id) ? 'standings-row--moved' : '',
                    isYou ? 'is-you' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <td>{row.rank}</td>
                  <td>
                    <Avatar
                      name={row.player.name}
                      src={row.player.avatarUrl}
                      className="standings-table__avatar"
                    />
                    <span className="player-name-stack">
                      <span>
                        {row.player.name}
                        {isYou && <span className="you-tag">{i18n.t('app.tournament.you')}</span>}
                        {!row.player.active && <small>{i18n.t('app.common.withdrawn')}</small>}
                      </span>
                      <PlayerDeckTag deck={row.player.deck} />
                      <span className="standings-table__record">
                        {i18n.t('app.tournament.recordShort', {
                          wins: row.wins,
                          losses: row.losses,
                          draws: row.draws,
                        })}
                      </span>
                    </span>
                  </td>
                  <td>
                    <strong>{row.points}</strong>
                  </td>
                  {extra(record(row))}
                  {extra(percent(row.winRate))}
                  {tracksKills && extra(row.kills)}
                  {tracksFirstBlood && extra(row.firstBloods)}
                  {extra(row.opponentStrength.toFixed(1))}
                  {extra(
                    row.averageWinTime !== undefined ? formatDuration(row.averageWinTime) : '—',
                  )}
                  {extra(row.roundsPlayed)}
                  <td className="standings-table__toggle">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={moreId}
                      aria-label={i18n.t('app.tournament.showDetails', { player: row.player.name })}
                      onClick={() =>
                        setExpanded((ids) =>
                          open ? ids.filter((id) => id !== row.player.id) : [...ids, row.player.id],
                        )
                      }
                    >
                      <ChevronDown aria-hidden />
                    </button>
                  </td>
                </tr>
                {open && (
                  <tr className="standings-table__more" id={moreId}>
                    <td colSpan={columnCount}>
                      <dl>
                        {extras(row).map(([label, value]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
