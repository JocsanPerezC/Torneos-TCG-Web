import type { LucideIcon } from 'lucide-react';
import i18n from '@/i18n';
import type { AdminTab } from '@/features/admin/adminCache';

export type AdminSection = {
  id: AdminTab;
  label: string;
  /** Etiqueta corta para la barra inferior de celular. */
  shortLabel?: string;
  icon: LucideIcon;
  /** Cantidad real de la sección; se omite mientras no se haya cargado. */
  count?: number;
};

type Props = {
  sections: AdminSection[];
  active: AdminTab;
  onSelect: (section: AdminTab) => void;
};

const accessibleName = (label: string, count?: number) =>
  count === undefined ? label : `${label} (${count})`;

/**
 * Secciones de la consola en el sidebar de escritorio; `collapsed` deja solo los íconos,
 * con el nombre como etiqueta accesible.
 */
export function AdminSectionNav({
  sections,
  active,
  onSelect,
  note,
  collapsed = false,
}: Props & { note?: string; collapsed?: boolean }) {
  return (
    <nav
      className={`admin-sections${collapsed ? ' is-collapsed' : ''}`}
      aria-label={i18n.t('app.admin.sectionsLabel')}
    >
      <ul>
        {sections.map(({ id, label, icon: Icon, count }) => (
          <li key={id}>
            <button
              type="button"
              className={`admin-sections__item${active === id ? ' is-active' : ''}`}
              aria-current={active === id ? 'page' : undefined}
              aria-label={collapsed ? accessibleName(label, count) : undefined}
              title={collapsed ? label : undefined}
              onClick={() => onSelect(id)}
            >
              <Icon aria-hidden="true" />
              <span className="admin-sections__label">{label}</span>
              {count !== undefined && <span className="admin-sections__count">{count}</span>}
            </button>
          </li>
        ))}
      </ul>
      {note && !collapsed && <p className="admin-sections__note">{note}</p>}
    </nav>
  );
}

/** Las mismas secciones en la barra inferior de celular, con el estilo de sus enlaces. */
export function AdminMobileSectionNav({ sections, active, onSelect }: Props) {
  return (
    // Con más de cinco secciones se usa la barra desplazable de la navegación de torneos.
    <nav
      className="app-mobile-nav is-tournament-navigation"
      aria-label={i18n.t('app.admin.sectionsLabel')}
    >
      {sections.map(({ id, label, shortLabel, icon: Icon, count }) => (
        <button
          key={id}
          type="button"
          className={`app-sidebar__link is-compact admin-mobile-section${active === id ? ' is-active' : ''}`}
          aria-current={active === id ? 'page' : undefined}
          aria-label={accessibleName(label, count)}
          onClick={() => onSelect(id)}
        >
          <Icon aria-hidden="true" />
          <span aria-hidden="true">{shortLabel ?? label}</span>
          {count !== undefined && (
            <b className="admin-mobile-section__count" aria-hidden="true">
              {count}
            </b>
          )}
        </button>
      ))}
    </nav>
  );
}
