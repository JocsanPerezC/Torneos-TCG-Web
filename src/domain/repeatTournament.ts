import { normalizeName, type Player, type Tournament } from '@/domain/types';

/**
 * Jugadores de un torneo anterior al repetirlo. Solo los manuales (sin cuenta) se pueden
 * inscribir de nuevo: una cuenta solo puede inscribirse a sí misma (trigger
 * enforce_player_profile_link), así que los vinculados tienen que unirse con la invitación.
 * Se toman los activos, sin nombres repetidos y en su orden de inscripción.
 */
export function repeatablePlayers(tournament: Tournament) {
  const active = [...tournament.players]
    .filter((player) => player.active)
    .sort((first, second) => first.tieBreaker - second.tieBreaker);
  const seen = new Set<string>();
  const manual: string[] = [];
  for (const player of active) {
    if (player.profileId) continue;
    const key = normalizeName(player.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    manual.push(player.name.trim());
  }
  const linked: Player[] = active.filter((player) => player.profileId);
  return { manual, linked };
}
