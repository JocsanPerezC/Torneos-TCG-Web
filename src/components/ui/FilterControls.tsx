import { ChevronDown, ListFilter, Search } from 'lucide-react';

export type FilterOption<T extends string> = {
  value: T;
  label: string;
  /** Cantidad de elementos de la opción; se muestra entre paréntesis. */
  count?: number;
};

/** Buscador con ícono; la etiqueta visible es el placeholder y también su nombre accesible. */
export function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="app-search">
      <Search aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="app-field"
        placeholder={label}
        aria-label={label}
      />
    </label>
  );
}

/** Filtro desplegable (select nativo) con forma de pill; cada opción puede mostrar su cantidad. */
export function FilterSelect<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <span className="app-filter-select">
      <ListFilter aria-hidden="true" />
      <select
        className="app-field"
        aria-label={label}
        title={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.count === undefined ? option.label : `${option.label} (${option.count})`}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" />
    </span>
  );
}
