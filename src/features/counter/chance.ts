/** Azar del contador: dados, moneda y la ruleta de «¿Quién empieza?». */

export function random(max: number) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] % max) + 1;
}

const SPIN_DURATION = 1000;

/** Pausas de una ruleta que arranca rápido y frena al final; siempre suman 1 segundo. */
export function spinDelays(steps: number) {
  const weights = Array.from({ length: steps }, (_, step) => 1 + (step / steps) ** 2.4 * 6);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => (weight / total) * SPIN_DURATION);
}
