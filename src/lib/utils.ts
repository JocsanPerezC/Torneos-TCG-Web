import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Inicial que muestran los avatares sin foto. Array.from no parte emojis ni letras compuestas. */
export function nameInitial(name: string) {
  return (Array.from(name.trim())[0] ?? '').toLocaleUpperCase();
}
