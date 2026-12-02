/**
 * Atributos de accesibilidad del campo: lo marca inválido y lo enlaza con su error y, si tiene,
 * con su ayuda. Va junto a FieldError.
 */
export function fieldErrorProps(errorId: string, error?: string, helpId?: string) {
  const describedBy = [helpId, error ? errorId : undefined].filter(Boolean).join(' ');
  return {
    'aria-invalid': Boolean(error),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
  };
}
