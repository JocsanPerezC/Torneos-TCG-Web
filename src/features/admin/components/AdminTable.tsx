import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SortState } from '@/features/admin/adminStats';
import i18n from '@/i18n';

/** Encabezado de columna que ordena la tabla; anuncia el orden actual con aria-sort. */
export function SortHeader<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  end = false,
}: {
  label: string;
  sortKey: K;
  sort: SortState<K>;
  onSort: (key: K) => void;
  end?: boolean;
}) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      className={end ? 'is-end' : undefined}
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        className={`admin-sort${active ? ' is-active' : ''}`}
        title={i18n.t('app.admin.table.sortBy', { column: label })}
        onClick={() => onSort(sortKey)}
      >
        {label}
        <Icon aria-hidden="true" />
      </button>
    </th>
  );
}

export function AdminPagination({
  page,
  pages,
  from,
  to,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  onPage: (page: number) => void;
}) {
  if (total === 0) return null;
  return (
    <nav className="admin-pagination" aria-label={i18n.t('app.admin.table.pagination')}>
      <span className="admin-pagination__range">
        {i18n.t('app.admin.table.range', { from, to, total })}
      </span>
      {pages > 1 && (
        <span className="admin-pagination__controls">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="app-button app-button--secondary"
            disabled={page <= 1}
            aria-label={i18n.t('app.admin.table.previous')}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </Button>
          <span aria-current="page">{i18n.t('app.admin.table.page', { page, pages })}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="app-button app-button--secondary"
            disabled={page >= pages}
            aria-label={i18n.t('app.admin.table.next')}
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </span>
      )}
    </nav>
  );
}
