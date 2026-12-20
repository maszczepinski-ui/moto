// Wypisanie z newslettera: link w e-mailu (GET) i przycisk „wypisz” w programie pocztowym (POST, List-Unsubscribe).
import { usun, poprawnyToken } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function wypisz(req: Request) {
  const t = new URL(req.url).searchParams.get('t') || '';
  if (!poprawnyToken(t)) return 'blad';
  try {
    await usun(t);
    return 'wypisano';
  } catch {
    return 'blad';
  }
}

export async function GET(req: Request) {
  return Response.redirect(new URL(`/newsletter/?status=${await wypisz(req)}`, req.url), 303);
}

export async function POST(req: Request) {
  const s = await wypisz(req);
  return new Response(s, { status: s === 'wypisano' ? 200 : 400 });
}
