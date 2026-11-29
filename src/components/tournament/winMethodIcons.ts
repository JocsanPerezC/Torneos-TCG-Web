import {
  Biohazard,
  Crown,
  Flag,
  Flame,
  Infinity as InfinityIcon,
  Sparkles,
  Swords,
  type LucideIcon,
} from 'lucide-react';
import type { WinMethod } from '@/domain/winMethods';

/** Ícono de cada forma de victoria; se usa en la configuración, la mesa y la vista pública. */
export const winMethodIcons: Record<WinMethod, LucideIcon> = {
  combat: Swords,
  commanderDamage: Crown,
  noncombat: Flame,
  combo: InfinityIcon,
  poison: Biohazard,
  alternate: Sparkles,
  concession: Flag,
};
