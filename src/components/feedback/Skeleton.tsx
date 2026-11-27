import type { CSSProperties, ReactNode } from 'react';

/** Bloque gris con brillo que ocupa el lugar de un texto o una cifra mientras llegan los datos. */
export function Skeleton({
  variant = 'line',
  width,
}: {
  variant?: 'line' | 'title' | 'number' | 'pill' | 'circle';
  width?: CSSProperties['width'];
}) {
  return (
    <span
      aria-hidden="true"
      className={`app-skeleton app-skeleton--${variant}`}
      style={width ? { width } : undefined}
    />
  );
}

/** Contenedor de un esqueleto: los lectores de pantalla oyen el texto, no los bloques. */
export function SkeletonRegion({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Tarjetas de torneo ("Mis torneos" del organizador), en la grilla de `.dashboard-shelf__grid`. */
export function TicketGridSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return (
    <SkeletonRegion label={label} className="dashboard-shelf">
      <div className="dashboard-shelf__grid">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="app-skeleton-card app-skeleton-card--ticket">
            <div className="app-skeleton-card__row">
              <Skeleton width="5.5rem" />
              <Skeleton variant="pill" />
            </div>
            <Skeleton variant="title" width={index % 2 ? '55%' : '70%'} />
            <Skeleton width="45%" />
            <Skeleton width="35%" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Tarjeta destacada del Inicio ("qué toca ahora"). */
export function FocusCardSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <div className="app-skeleton-card app-skeleton-card--focus">
        <Skeleton variant="circle" />
        <Skeleton width="6rem" />
        <Skeleton variant="title" width="60%" />
        <Skeleton width="40%" />
      </div>
    </SkeletonRegion>
  );
}

/** Filas de una lista, con la forma de `.dashboard-history__list`. */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="dashboard-history__list" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="app-skeleton-row">
          <Skeleton variant="circle" />
          <Skeleton width={index % 2 ? '45%' : '60%'} />
          <Skeleton width="5rem" />
        </div>
      ))}
    </div>
  );
}

/** Notas de estadísticas (bitácora de batalla): sello, cifra grande y una línea. */
export function StatisticsSkeleton({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <SkeletonRegion label={label} className="app-skeleton-grid">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="app-skeleton-card app-skeleton-card--note">
          <Skeleton variant="circle" />
          <Skeleton variant="number" width="45%" />
          <Skeleton width="70%" />
        </div>
      ))}
    </SkeletonRegion>
  );
}
