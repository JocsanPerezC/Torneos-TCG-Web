import { describe, expect, it } from 'vitest';
import { injectPreview, previewFor } from '../api/share.ts';

describe('previewFor', () => {
  it('describe un torneo en curso con sus jugadores activos y la ronda', () => {
    const preview = previewFor('t', {
      name: 'Commander de sábado',
      format: 'Commander',
      status: 'activo',
      plannedRounds: 4,
      rounds: [{}, {}],
      players: [{ active: true }, { active: true }, { active: false }],
    });
    expect(preview?.title).toBe('Commander de sábado · EDH Tournaments');
    expect(preview?.description).toBe(
      'Commander · 2 jugadores · En curso · Ronda 2 de 4. Mira las mesas y la clasificación.',
    );
  });

  it('distingue un torneo sin rondas y uno finalizado', () => {
    const base = { name: 'Liga', format: 'cEDH', players: [{ active: true }] };
    expect(previewFor('t', { ...base, rounds: [] })?.description).toBe(
      'cEDH · 1 jugador · Por empezar. Las mesas aparecerán al generar la primera ronda.',
    );
    expect(previewFor('t', { ...base, status: 'finalizado', rounds: [{}] })?.description).toBe(
      'cEDH · 1 jugador · Finalizado. Mira la clasificación final.',
    );
  });

  it('suma las victorias del historial de un perfil', () => {
    const preview = previewFor('u', { nickname: 'bruno', history: [{ wins: 2 }, { wins: 1 }] });
    expect(preview?.title).toBe('bruno · Perfil de jugador · EDH Tournaments');
    expect(preview?.description).toMatch(/^2 torneos · 3 victorias\./);
  });

  it('toma la primera fila de una invitación y avisa si no quedan cupos', () => {
    const preview = previewFor('unirse', [
      { name: 'Liga', format: 'Commander', available_slots: 1 },
    ]);
    expect(preview?.title).toBe('Te invitaron a Liga · EDH Tournaments');
    expect(preview?.description).toMatch(/^Commander · 1 cupo libre\./);
    expect(
      previewFor('unirse', [{ name: 'Liga', format: 'Commander', available_slots: 0 }])
        ?.description,
    ).toMatch(/Sin cupos libres/);
  });

  it('no inventa vista previa sin datos', () => {
    expect(previewFor('t', null)).toBeUndefined();
    expect(previewFor('u', 'texto')).toBeUndefined();
    expect(previewFor('unirse', [])).toBeUndefined();
  });
});

describe('injectPreview', () => {
  const html = [
    '<html><head>',
    '<title>EDH Tournaments</title>',
    '<!-- vista-previa -->',
    '<meta property="og:title" content="General" />',
    '<!-- /vista-previa -->',
    '</head><body><div id="root"></div></body></html>',
  ].join('\n');

  it('cambia el bloque y el título, y conserva el resto', () => {
    const result = injectPreview(
      html,
      { title: 'Liga · EDH Tournaments', description: 'Descripción' },
      'https://example.test/t/abc',
      'https://example.test',
    );
    expect(result).not.toContain('content="General"');
    expect(result).toContain('<title>Liga · EDH Tournaments</title>');
    expect(result).toContain('<meta property="og:title" content="Liga · EDH Tournaments" />');
    expect(result).toContain('<link rel="canonical" href="https://example.test/t/abc" />');
    expect(result).toContain('content="https://example.test/og-image.png"');
    expect(result).toContain('<div id="root"></div>');
    expect(result.match(/<!-- vista-previa -->/g)).toHaveLength(1);
  });

  it('escapa el HTML de los nombres', () => {
    const result = injectPreview(
      html,
      { title: '<script>alert("x")</script> & "Liga"', description: "O'Brien" },
      'https://example.test/t/abc',
      'https://example.test',
    );
    expect(result).not.toContain('<script>');
    expect(result).toContain(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &quot;Liga&quot;',
    );
    expect(result).toContain('O&#39;Brien');
  });
});
