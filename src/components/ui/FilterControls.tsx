import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

export type FilterOption<T extends string> = {
  value: T;
  label: string;
  /** Cantidad de elementos de la opción; se muestra en la lista abierta, a la derecha. */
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

const GAP = 6;
const MARGIN = 12;
// Si debajo caben menos de esto y arriba hay más sitio, la capa se abre hacia arriba.
const MIN_HEIGHT = 220;

/**
 * Posición de una capa flotante pegada a la derecha de `anchor`. La capa va en un portal al
 * body con position: fixed, así ningún contenedor con overflow (como el main de la app) la
 * recorta. `place` la recalcula; se llama al abrir y con cada scroll o cambio de tamaño.
 */
function useAnchoredLayer(anchor: RefObject<HTMLElement | null>, open: boolean) {
  const [style, setStyle] = useState<CSSProperties>();
  const place = useCallback(() => {
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom - GAP - MARGIN;
    const above = rect.top - GAP - MARGIN;
    const up = below < MIN_HEIGHT && above > below;
    setStyle({
      position: 'fixed',
      right: Math.max(MARGIN, window.innerWidth - rect.right),
      minWidth: rect.width,
      maxHeight: Math.max(120, up ? above : below),
      ...(up ? { bottom: window.innerHeight - rect.top + GAP } : { top: rect.bottom + GAP }),
    });
  }, [anchor]);
  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);
  return { style, place };
}

/**
 * Filtro desplegable con forma de pill. La lista es propia (patrón listbox de ARIA) porque la
 * del <select> nativo la dibuja el sistema y no se le puede dar estilo. Se maneja con flechas,
 * Inicio/Fin, Enter o Espacio para elegir y Escape o Tab para cerrar.
 */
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
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const layer = useAnchoredLayer(button, open);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options[selectedIndex];
  const optionId = (index: number) => `${id}-option-${index}`;

  // Abierta: el foco pasa a la lista y un clic fuera la cierra.
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !list.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  // La opción activa siempre queda a la vista cuando la lista tiene scroll.
  useEffect(() => {
    if (open)
      document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, id]);

  const show = () => {
    layer.place();
    setActive(selectedIndex);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const choose = (index: number) => {
    onChange(options[index].value);
    close();
  };
  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      show();
    }
  };
  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      // La lista vive al final del body: Tab vuelve al botón en vez de saltar fuera de la página.
      event.preventDefault();
      close();
    }
  };

  return (
    <span className="app-filter-select" ref={root}>
      <button
        ref={button}
        type="button"
        className="app-filter-select__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={`${label}: ${selected?.label ?? ''}`}
        title={label}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onButtonKeyDown}
      >
        <span>{selected?.label}</span>
        <ChevronDown aria-hidden="true" className="app-filter-select__chevron" />
      </button>
      {open &&
        createPortal(
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={optionId(active)}
            className="app-filter-select__list"
            style={layer.style}
            onKeyDown={onListKeyDown}
          >
            {options.map((option, index) => (
              // El teclado se maneja en la lista (aria-activedescendant); cada opción solo recibe clics.
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={option.value === value}
                className={index === active ? 'is-active' : undefined}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
              >
                <Check aria-hidden="true" className="app-filter-select__check" />
                <span className="app-filter-select__label">{option.label}</span>
                {option.count !== undefined && (
                  <span className="app-filter-select__count">{option.count}</span>
                )}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </span>
  );
}

export type FilterGroup = {
  /** Nombre del grupo de opciones (atributo name de los radios). */
  name: string;
  label: string;
  value: string;
  options: FilterOption<string>[];
  onChange: (value: string) => void;
};

/**
 * Un solo botón "Filtros" que abre un panel con varios grupos (estado, formato, orden...).
 * Cada grupo son radios nativos dentro de un fieldset: flechas para cambiar dentro del grupo,
 * Tab para pasar al siguiente. Cada elección se aplica al momento y el panel sigue abierto;
 * se cierra con Escape o con un clic fuera.
 */
export function FilterMenu({
  label,
  groups,
  active,
  clearLabel,
  onClear,
}: {
  label: string;
  groups: FilterGroup[];
  /** Hay algo distinto de lo predeterminado: el botón se marca y aparece "Limpiar". */
  active: boolean;
  clearLabel: string;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const layer = useAnchoredLayer(button, open);
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // Al abrir, el foco va a la opción elegida del primer grupo.
    panel.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !panel.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div
      className="app-filter-menu"
      ref={root}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        close();
      }}
    >
      <button
        ref={button}
        type="button"
        className={`app-filter-select__button${active ? ' is-active' : ''}`}
        aria-expanded={open}
        aria-controls={open ? `${id}-panel` : undefined}
        onClick={() => {
          if (open) return setOpen(false);
          layer.place();
          setOpen(true);
        }}
      >
        <span>{label}</span>
        <ChevronDown aria-hidden="true" className="app-filter-select__chevron" />
      </button>
      {open &&
        createPortal(
          <div
            ref={panel}
            id={`${id}-panel`}
            role="group"
            aria-label={label}
            className="app-filter-menu__panel"
            style={layer.style}
            onKeyDown={(event) => {
              // El panel vive al final del body: al salir con Tab se vuelve al botón.
              if (event.key !== 'Tab') return;
              const stops = [
                ...(panel.current?.querySelectorAll<HTMLElement>('input:checked, button') ?? []),
              ];
              const edge = event.shiftKey ? stops[0] : stops.at(-1);
              if (document.activeElement !== edge) return;
              event.preventDefault();
              close();
            }}
          >
            {groups.map((group) => (
              <fieldset key={group.name}>
                <legend>{group.label}</legend>
                {group.options.map((option) => (
                  <label key={option.value} className="app-filter-menu__option">
                    <input
                      type="radio"
                      className="sr-only"
                      name={`${id}-${group.name}`}
                      value={option.value}
                      checked={group.value === option.value}
                      onChange={() => group.onChange(option.value)}
                    />
                    <Check aria-hidden="true" className="app-filter-select__check" />
                    <span className="app-filter-select__label">{option.label}</span>
                    {option.count !== undefined && (
                      <span className="app-filter-select__count">{option.count}</span>
                    )}
                  </label>
                ))}
              </fieldset>
            ))}
            {active && (
              <div className="app-filter-menu__footer">
                <button type="button" className="app-action-muted" onClick={onClear}>
                  {clearLabel}
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
