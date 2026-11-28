import { Ban, Printer, Shuffle, type LucideIcon } from 'lucide-react';
import type { RuleTag } from '@/domain/tournamentRules';

/** Ícono de cada etiqueta informativa del torneo (configuración y vista pública). */
export const ruleTagIcons: Record<RuleTag, LucideIcon> = {
  proxies: Printer,
  banlist: Ban,
  mulligan: Shuffle,
};
