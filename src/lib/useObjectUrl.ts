import { useEffect, useMemo } from 'react';

/** URL local (`blob:`) para mostrar un archivo elegido; se libera al cambiar de archivo o desmontar. */
export function useObjectUrl(file: Blob | undefined) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
