import { Navigate } from 'react-router-dom';
import { useAuth } from '@/state/AuthContext';
import { PlayerStatisticsPage } from '@/features/player/PlayerStatisticsPage';
import { OrganizerStatisticsPage } from '@/features/dashboard/OrganizerStatisticsPage';

import { Layout } from '@/components/layout/Layout';

/** /estadisticas: las del jugador o, para un organizador, las de sus torneos. */
export function PlayerStatisticsRoute() {
  const { configured, isAdmin, isPlayer, loading, user } = useAuth();
  if (configured && !loading && !user) return <Navigate to="/login" replace />;
  if (!loading && isAdmin) return <Navigate to="/admin" replace />;
  // Mientras carga la sesión no se sabe el rol: no se muestra ninguna de las dos.
  if (loading) return <Layout>{null}</Layout>;
  return <Layout>{isPlayer ? <PlayerStatisticsPage /> : <OrganizerStatisticsPage />}</Layout>;
}
