import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { SearchField } from '@/components/ui/FilterControls';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
  /** Con ícono, el texto pasa a ser el nombre accesible del botón. */
  icon?: LucideIcon;
};

/** Grupo de botones excluyentes (filtros o vistas); el activo va en verde relleno. */
export function AdminSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="admin-segmented" role="group" aria-label={label}>
      {options.map(({ value: option, label: text, count, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-label={Icon ? text : undefined}
          title={Icon ? text : undefined}
          className={Icon ? 'is-icon' : undefined}
          onClick={() => onChange(option)}
        >
          {Icon ? <Icon aria-hidden="true" /> : text}
          {count !== undefined && <span className="admin-segmented__count">{count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Fila de herramientas de una sección: filtros, buscador, total y acción a la derecha. */
export function AdminToolbar({
  filters,
  search,
  onSearch,
  searchLabel,
  total,
  actions,
}: {
  filters?: ReactNode;
  search: string;
  onSearch: (value: string) => void;
  searchLabel: string;
  total?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="admin-toolbar">
      {filters}
      <SearchField value={search} onChange={onSearch} label={searchLabel} />
      <span className="admin-toolbar__end">
        {total && <span className="admin-toolbar__total">{total}</span>}
        {actions}
      </span>
    </div>
  );
}
