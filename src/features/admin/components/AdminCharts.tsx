import type { CSSProperties, ReactNode } from 'react';
import { niceCeiling } from '@/features/admin/adminStats';
import i18n from '@/i18n';

export type ColumnDatum = {
  key: string;
  /** Etiqueta corta del eje (p. ej. "23 nov"). */
  label: string;
  /** Texto completo del periodo para el tooltip y la tabla (p. ej. "Semana del 23 nov"). */
  detail: string;
  count: number;
};

/**
 * Columnas de una sola serie (conteo por periodo). Un solo color: el título dice qué se mide.
 * Etiqueta solo el último periodo; el resto se lee en el eje, el tooltip o la tabla oculta.
 */
export function AdminColumnChart({
  title,
  summary,
  data,
  periodLabel,
}: {
  title: string;
  summary?: string;
  data: ColumnDatum[];
  periodLabel: string;
}) {
  const ceiling = niceCeiling(Math.max(0, ...data.map((datum) => datum.count)));
  const last = data.at(-1);
  return (
    <figure className="admin-chart">
      <figcaption className="admin-chart__caption">
        <span className="admin-chart__title">{title}</span>
        {summary && <span className="admin-chart__summary">{summary}</span>}
      </figcaption>
      <div className="admin-chart__plot" aria-hidden="true">
        <span className="admin-chart__tick is-top">{ceiling}</span>
        <span className="admin-chart__tick is-zero">0</span>
        <ol className="admin-chart__columns">
          {data.map((datum) => (
            <li
              key={datum.key}
              style={{ '--value': datum.count / ceiling } as CSSProperties}
              className={datum.count === 0 ? 'is-empty' : undefined}
            >
              <span className="admin-chart__bar" />
              {datum === last && <span className="admin-chart__value">{datum.count}</span>}
              <span className="admin-chart__tooltip">
                {datum.detail}: <b>{datum.count}</b>
              </span>
            </li>
          ))}
        </ol>
      </div>
      {data.length > 0 && (
        <div className="admin-chart__axis" aria-hidden="true">
          <span>{data[0].label}</span>
          <span>{last?.label}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{periodLabel}</th>
            <th scope="col">{i18n.t('app.admin.home.countColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((datum) => (
            <tr key={datum.key}>
              <th scope="row">{datum.detail}</th>
              <td>{datum.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export type BarDatum = {
  key: string;
  label: ReactNode;
  /** Texto secundario debajo del nombre (p. ej. "12 jugadores"). */
  hint?: string;
  count: number;
  /** Texto del valor; por defecto, el número. */
  value?: string;
};

/** Ranking horizontal: nombre, barra proporcional al mayor y valor al final. */
export function AdminBarList({ data, empty }: { data: BarDatum[]; empty: string }) {
  if (data.length === 0) return <p className="admin-muted m-0 text-sm">{empty}</p>;
  const largest = Math.max(1, ...data.map((datum) => datum.count));
  return (
    <ol className="admin-bars">
      {data.map((datum) => (
        <li key={datum.key}>
          <span className="admin-bars__label">
            {datum.label}
            {datum.hint && <small>{datum.hint}</small>}
          </span>
          <span className="admin-bars__track" aria-hidden="true">
            <span style={{ width: `${(datum.count / largest) * 100}%` }} />
          </span>
          <span className="admin-bars__value">{datum.value ?? datum.count}</span>
        </li>
      ))}
    </ol>
  );
}
