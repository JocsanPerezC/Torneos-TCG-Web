// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isInstalledApp } from '@/lib/installedApp';

function mockDisplayMode(standalone: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: standalone && query.includes('standalone'),
    media: query,
  }));
}

describe('isInstalledApp', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (navigator as Navigator & { standalone?: boolean }).standalone;
  });

  it('distingue la app instalada de una pestaña del navegador', () => {
    mockDisplayMode(false);
    expect(isInstalledApp()).toBe(false);
    mockDisplayMode(true);
    expect(isInstalledApp()).toBe(true);
  });

  it('reconoce la app abierta desde la pantalla de inicio de iOS', () => {
    mockDisplayMode(false);
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    expect(isInstalledApp()).toBe(true);
  });
});
