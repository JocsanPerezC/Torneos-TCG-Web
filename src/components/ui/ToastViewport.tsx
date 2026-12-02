import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import i18n from '@/i18n';
import { prefersReducedMotion } from '@/lib/appearance/motion';
import { currentToasts, dismissToast, subscribeToasts } from '@/components/ui/toast';

export function ToastViewport() {
  const [items, setItems] = useState(currentToasts);
  const nodes = useRef(new Map<number, HTMLElement>());
  const positions = useRef(new Map<number, number>());

  useEffect(() => {
    return subscribeToasts(() => setItems(currentToasts()));
  }, []);

  useLayoutEffect(() => {
    const nextPositions = new Map<number, number>();
    for (const toast of items) {
      const node = nodes.current.get(toast.id);
      if (!node) continue;
      const top = node.getBoundingClientRect().top;
      const previousTop = positions.current.get(toast.id);
      if (previousTop !== undefined && previousTop !== top && !prefersReducedMotion()) {
        node.animate(
          [{ transform: `translateY(${previousTop - top}px)` }, { transform: 'translateY(0)' }],
          { duration: 280, easing: 'ease-out' },
        );
      }
      nextPositions.set(toast.id, top);
    }
    positions.current = nextPositions;
  }, [items]);

  return (
    <div className="toast-viewport" aria-live="polite">
      {items.map((toast) => (
        <article
          key={toast.id}
          ref={(node) => {
            if (node) nodes.current.set(toast.id, node);
            else nodes.current.delete(toast.id);
          }}
          role={toast.error ? 'alert' : 'status'}
          data-tone={toast.error ? 'error' : 'success'}
          className={`app-toast ${toast.exiting ? 'toast-exit' : 'toast-enter'}`}
        >
          <span className="app-toast__indicator" aria-hidden />
          <div className="app-toast__content">
            <strong>
              {i18n.t(toast.error ? 'app.toast.errorTitle' : 'app.toast.successTitle')}
            </strong>
            <div className="app-toast__description">{toast.message}</div>
          </div>
          <button
            type="button"
            className="app-toast__close"
            onClick={() => dismissToast(toast.id)}
            aria-label={i18n.t('app.toast.close')}
          >
            <X size={16} aria-hidden />
          </button>
        </article>
      ))}
    </div>
  );
}
