import { useState } from 'react';
import { nameInitial } from '@/lib/utils';

export function Avatar({
  name,
  src,
  className,
}: {
  name: string;
  src?: string;
  className: string;
}) {
  // Se recuerda qué imagen falló: si cambia `src`, la nueva se vuelve a intentar.
  const [failedSrc, setFailedSrc] = useState<string>();
  const failed = failedSrc !== undefined && failedSrc === src;

  return (
    <span className={className} aria-hidden="true">
      {src && !failed ? (
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} />
      ) : (
        nameInitial(name)
      )}
    </span>
  );
}
