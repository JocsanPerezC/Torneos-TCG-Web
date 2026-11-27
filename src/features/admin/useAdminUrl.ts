import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminTab } from '@/features/admin/adminCache';

/** Nombre de cada sección en la URL (/admin?seccion=torneos). Inicio no lleva parámetro. */
const SECTION_SLUGS: Record<AdminTab, string> = {
  overview: 'inicio',
  accounts: 'cuentas',
  tournaments: 'torneos',
  players: 'jugadores',
  details: 'datos',
  activity: 'actividad',
  access: 'accesos',
};

/**
 * Estado de la consola en la URL: sección, búsqueda, filtros, orden, página y cuenta abierta.
 * Sobrevive a recargar y se puede compartir. Los filtros se reemplazan en el historial; cambiar
 * de sección o abrir una cuenta sí agrega una entrada, para que "Atrás" vuelva.
 */
export function useAdminUrl() {
  const [params, setParams] = useSearchParams();
  const slug = params.get('seccion');
  const section = ((Object.keys(SECTION_SLUGS) as AdminTab[]).find(
    (tab) => SECTION_SLUGS[tab] === slug,
  ) ?? 'overview') as AdminTab;

  // Estable mientras la URL no cambie: el modal de detalle depende de esta función para cerrar.
  const update = useCallback(
    (changes: Record<string, string | number | null | undefined>, push = false) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [name, value] of Object.entries(changes)) {
            if (value === undefined || value === null || value === '') next.delete(name);
            else next.set(name, String(value));
          }
          return next;
        },
        { replace: !push },
      ),
    [setParams],
  );

  return {
    section,
    get: (name: string) => params.get(name) ?? '',
    update,
    /** Cambia de sección y descarta los filtros de la anterior. */
    goTo: (tab: AdminTab) =>
      setParams(tab === 'overview' ? {} : { seccion: SECTION_SLUGS[tab] }, { replace: false }),
  };
}
