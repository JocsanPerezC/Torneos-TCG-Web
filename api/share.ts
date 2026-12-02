/**
 * Vista previa al compartir (Open Graph y Twitter) de los enlaces públicos.
 *
 * WhatsApp, Discord y compañía no ejecutan JavaScript: leen las etiquetas del HTML. vercel.json
 * reescribe /t/:slug, /u/:apodo y /unirse/:token a esta función, que toma el index.html del
 * despliegue y cambia el bloque entre `<!-- vista-previa -->` y `<!-- /vista-previa -->` por uno
 * con el nombre del torneo, del jugador o de la invitación. La app carga igual que siempre.
 * Si algo falla (Supabase, enlace inexistente), deja la vista previa general del sitio.
 *
 * Solo usa la clave pública (anon) y funciones que ya están abiertas a `anon`.
 */

const SITE = 'EDH Tournaments';
const IMAGE = '/og-image.png';
const PREVIEW_BLOCK = /<!-- vista-previa -->[\s\S]*?<!-- \/vista-previa -->/;

type Kind = 't' | 'u' | 'unirse';
export type Preview = { title: string; description: string };
type Row = Record<string, unknown>;

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  );

const plural = (count: number, one: string, other: string) =>
  `${count} ${count === 1 ? one : other}`;

/** Título y descripción de cada tipo de enlace, a partir de lo que devuelve Supabase. */
export function previewFor(kind: Kind, data: unknown): Preview | undefined {
  if (!data || typeof data !== 'object') return undefined;
  if (kind === 't') {
    const tournament = data as Row;
    const rounds = Array.isArray(tournament.rounds) ? tournament.rounds.length : 0;
    const players = Array.isArray(tournament.players)
      ? (tournament.players as Row[]).filter((player) => player.active !== false).length
      : 0;
    const status =
      tournament.status === 'finalizado'
        ? 'Finalizado. Mira la clasificación final'
        : rounds
          ? `En curso · Ronda ${rounds} de ${Number(tournament.plannedRounds) || rounds}. Mira las mesas y la clasificación`
          : 'Por empezar. Las mesas aparecerán al generar la primera ronda';
    return {
      title: `${String(tournament.name)} · ${SITE}`,
      description: `${String(tournament.format)} · ${plural(players, 'jugador', 'jugadores')} · ${status}.`,
    };
  }
  if (kind === 'u') {
    const profile = data as Row;
    const history = Array.isArray(profile.history) ? (profile.history as Row[]) : [];
    const wins = history.reduce((total, entry) => total + (Number(entry.wins) || 0), 0);
    return {
      title: `${String(profile.nickname)} · Perfil de jugador · ${SITE}`,
      description: `${plural(history.length, 'torneo', 'torneos')} · ${plural(wins, 'victoria', 'victorias')}. Mira su historial, sus comandantes y sus estadísticas.`,
    };
  }
  const invitation = (Array.isArray(data) ? data[0] : data) as Row | undefined;
  if (!invitation?.name) return undefined;
  const slots = Number(invitation.available_slots) || 0;
  return {
    title: `Te invitaron a ${String(invitation.name)} · ${SITE}`,
    description: `${String(invitation.format)} · ${
      slots ? plural(slots, 'cupo libre', 'cupos libres') : 'Sin cupos libres'
    }. Inscríbete con tu cuenta de ${SITE}.`,
  };
}

/** Cambia el bloque de la vista previa, el título y la dirección canónica del index.html. */
export function injectPreview(html: string, preview: Preview, pageUrl: string, origin: string) {
  const title = escapeHtml(preview.title);
  const description = escapeHtml(preview.description);
  const url = escapeHtml(pageUrl);
  const image = escapeHtml(new URL(IMAGE, origin).toString());
  const block = [
    '<!-- vista-previa -->',
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE}" />`,
    `<meta property="og:locale" content="es_ES" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${SITE}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    '<!-- /vista-previa -->',
  ].join('\n    ');
  return html
    .replace(PREVIEW_BLOCK, block)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
}

const RPC: Record<Kind, { name: string; body: (id: string) => Row }> = {
  t: { name: 'get_public_tournament', body: (id) => ({ slug: id }) },
  u: { name: 'get_public_profile', body: (id) => ({ p_nickname: id }) },
  unirse: { name: 'get_joinable_tournament', body: (id) => ({ p_token: id }) },
};

async function loadData(kind: Kind, id: string) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !anonKey) return undefined;
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${RPC[kind].name}`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      authorization: `Bearer ${anonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(RPC[kind].body(id)),
    signal: AbortSignal.timeout(3000),
  });
  return response.ok ? response.json() : undefined;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind') as Kind | null;
  const id = url.searchParams.get('id') ?? '';
  const page = await fetch(new URL('/index.html', url.origin));
  let html = await page.text();
  if (kind && kind in RPC && id) {
    try {
      const preview = previewFor(kind, await loadData(kind, id));
      if (preview) {
        const path = `/${kind}/${encodeURIComponent(id)}`;
        html = injectPreview(html, preview, new URL(path, url.origin).toString(), url.origin);
      }
    } catch {
      // Sin datos: queda la vista previa general del sitio.
    }
  }
  return new Response(html, {
    status: page.ok ? 200 : page.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Corto: un torneo cambia de ronda y un despliegue nuevo cambia el index.html.
      'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
