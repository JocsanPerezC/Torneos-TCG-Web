import { useTranslation } from 'react-i18next';

/** Mensaje de error debajo de un campo. `error` es la clave de i18n; sin ella no muestra nada. */
export function FieldError({ id, error }: { id: string; error?: string }) {
  const { t } = useTranslation();
  return error ? (
    <p id={id} className="app-field-error">
      {t(error)}
    </p>
  ) : null;
}
