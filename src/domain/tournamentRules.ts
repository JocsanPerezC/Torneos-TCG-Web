/**
 * Reglas informativas del torneo (dentro de "Reglas de la casa"): se muestran en la página
 * del torneo y no cambian cómo se puntúa. Los valores coinciden con las restricciones de
 * `tournaments.max_bracket` y `tournaments.rule_tags`.
 */
export const BRACKETS = [1, 2, 3, 4, 5] as const;
export type Bracket = (typeof BRACKETS)[number];

export const RULE_TAGS = ['proxies', 'banlist', 'mulligan'] as const;
export type RuleTag = (typeof RULE_TAGS)[number];

/** Bracket con el que arranca la regla al encenderla. */
export const DEFAULT_BRACKET: Bracket = 3;

export function isBracket(value: unknown): value is Bracket {
  return typeof value === 'number' && (BRACKETS as readonly number[]).includes(value);
}

/** Etiquetas válidas, sin repetir y en el orden canónico. */
export function cleanRuleTags(tags?: readonly unknown[]): RuleTag[] {
  return RULE_TAGS.filter((tag) => tags?.includes(tag));
}
