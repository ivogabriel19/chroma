import type { APIRoute } from 'astro';
import { getSessionFromCookies } from '../../../lib/supabase';
import { createPalette } from '../../../lib/palettes';

export const POST: APIRoute = async ({ request, redirect }) => {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const cookieMap = parseCookies(cookieHeader);
  const session = await getSessionFromCookies(cookieMap);

  if (!session) return redirect('/login');

  const body = await request.json();
  const { name, colors, tags } = body;

  if (!name || !Array.isArray(colors)) {
    return new Response('Datos inválidos', { status: 400 });
  }

  const cleanTags = Array.isArray(tags)
    ? tags.filter((t: unknown) => typeof t === 'string' && t.trim()).map((t: string) => t.trim()).slice(0, 8)
    : [];

  try {
    const palette = await createPalette(session.user.id, name, colors, cleanTags);
    return new Response(JSON.stringify(palette), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(msg, { status: 500 });
  }
};

function parseCookies(header: string): Record<string, string> {
  return Object.fromEntries(
    header.split(';').map(c => {
      const [k, ...v] = c.trim().split('=');
      return [k, v.join('=')];
    })
  );
}