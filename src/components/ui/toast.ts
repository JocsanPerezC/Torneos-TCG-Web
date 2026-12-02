import type { ReactNode } from 'react';

/** Avisos emergentes: el estado vive fuera de React y `ToastViewport` lo dibuja. */

export type Toast = { id: number; message: ReactNode; error: boolean; exiting?: boolean };

let nextToastId = 0;
let toasts: Toast[] = [];
const listeners = new Set<() => void>();

export function currentToasts() {
  return toasts;
}

/** Avisa cada cambio; devuelve la función para dejar de escuchar. */
export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function dismissToast(id: number) {
  toasts = toasts.map((toast) => (toast.id === id ? { ...toast, exiting: true } : toast));
  notify();
  window.setTimeout(() => {
    toasts = toasts.filter((toast) => toast.id !== id);
    notify();
  }, 220);
}

export function showToast(message: ReactNode, error = false) {
  const id = nextToastId++;
  // Un aviso de éxito nuevo reemplaza a los anteriores ("Ronda generada" → "Ronda iniciada"):
  // no se apilan. Los errores se quedan hasta que vencen.
  if (!error)
    for (const toast of toasts) if (!toast.error && !toast.exiting) dismissToast(toast.id);
  toasts = [...toasts, { id, message, error }];
  notify();
  window.setTimeout(() => {
    toasts = toasts.map((toast) => (toast.id === id ? { ...toast, exiting: true } : toast));
    notify();
  }, 3500);
  window.setTimeout(() => {
    toasts = toasts.filter((toast) => toast.id !== id);
    notify();
  }, 4000);
}
