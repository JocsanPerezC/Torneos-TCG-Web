import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { AuthContext, type AuthStore } from '@/state/AuthContext';
import { TournamentContext, type TournamentStore } from '@/state/TournamentContext';
import type { Tournament } from '@/domain/types';
import { showcaseStandings, showcaseTournament } from '@/features/showcase/fixtures';

// Providers mínimos: los componentes leen datos de ejemplo y ninguna acción toca Supabase.

const noop = async () => undefined;
const showcaseUser = {
  id: 'showcase-organizer',
  email: 'organizador@ejemplo.com',
  user_metadata: { display_name: 'Organizador demo' },
} as unknown as User;

export function ShowcaseAuthProvider({
  children,
  signedIn = true,
  superAdmin = false,
}: {
  children: ReactNode;
  signedIn?: boolean;
  /** Muestra las acciones de superadministración (consola de administración). */
  superAdmin?: boolean;
}) {
  const value: AuthStore = {
    user: signedIn ? showcaseUser : null,
    role: signedIn ? (superAdmin ? 'super_admin' : 'organizer') : null,
    isAdmin: superAdmin,
    isSuperAdmin: superAdmin,
    isPlayer: false,
    requiresRoleSelection: false,
    requiresLegalConsent: false,
    loading: false,
    configured: signedIn,
    signIn: noop,
    signUp: noop,
    completeRegistrationRole: noop,
    isNicknameAvailable: async () => true,
    saveNickname: async (nickname: string) => nickname,
    resetPassword: noop,
    updatePassword: noop,
    acceptLegalConsent: noop,
    signOut: noop,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const tournamentStore: TournamentStore = {
  tournaments: [showcaseTournament],
  ready: true,
  refreshTournaments: noop,
  createTournament: async () => showcaseTournament,
  updateTournament: () => undefined,
  removeTournament: async () => true,
  addPlayers: () => ({ added: 0, addedIds: [] }),
  renamePlayer: () => undefined,
  togglePlayer: () => undefined,
  removePlayer: () => undefined,
  generateRound: noop,
  startRound: () => undefined,
  setRoundStatus: () => undefined,
  completeRound: () => undefined,
  movePlayer: () => undefined,
  savePod: () => undefined,
  podSaveState: () => undefined,
  reopenRound: () => undefined,
  deleteLastRound: () => undefined,
  standingsFor: () => showcaseStandings,
};

export function ShowcaseTournamentProvider({
  children,
  tournaments,
}: {
  children: ReactNode;
  /** Otros torneos de ejemplo (p. ej. para "Mis torneos"); por defecto, el torneo de muestra. */
  tournaments?: Tournament[];
}) {
  return (
    <TournamentContext.Provider
      value={tournaments ? { ...tournamentStore, tournaments } : tournamentStore}
    >
      {children}
    </TournamentContext.Provider>
  );
}
