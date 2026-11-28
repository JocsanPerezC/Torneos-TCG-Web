import { describe, expect, it } from 'vitest';
import { WIN_METHODS, enabledWinMethods, isWinMethod } from '@/domain/winMethods';

describe('winMethods', () => {
  it('sin lista guardada, ofrece todas las formas', () => {
    expect(enabledWinMethods()).toEqual([...WIN_METHODS]);
    expect(enabledWinMethods([])).toEqual([...WIN_METHODS]);
  });

  it('respeta el orden canónico y descarta valores desconocidos', () => {
    expect(enabledWinMethods(['poison', 'combo', 'otra'])).toEqual(['combo', 'poison']);
  });

  it('si ningún valor es válido, vuelve a todas', () => {
    expect(enabledWinMethods(['otra'])).toEqual([...WIN_METHODS]);
  });

  it('reconoce solo las formas conocidas', () => {
    expect(isWinMethod('noncombat')).toBe(true);
    expect(isWinMethod('mill')).toBe(false);
    expect(isWinMethod(undefined)).toBe(false);
  });
});
