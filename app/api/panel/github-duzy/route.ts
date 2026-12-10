// Duże zapisy do GitHuba (np. film do posta – do ~100 MB).
// Vercel przyjmuje w jednym zapytaniu najwyżej ~4,5 MB, więc panel najpierw wgrywa treść do prywatnego magazynu Vercel Blob,
// a tutaj serwer ją pobiera, wysyła do GitHuba i od razu kasuje z magazynu.
import { get, del } from '@vercel/blob';
import { json, zalogowany } from '@/lib/panel-sesja';
import { przekazDoGithuba } from '@/lib/panel-github';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Sesja wygasła – zaloguj się ponownie.' }, 401);
  const b = (await req.json().catch(() => ({}))) as { metoda?: string; sciezka?: string; plik?: string };
  if (!b.plik || !/^https:\/\/[^/]+\.blob\.vercel-storage\.com\/panel-wgrane\//.test(b.plik)) return json({ blad: 'Zły plik.' }, 400);
  if (!['POST', 'PUT', 'PATCH'].includes(String(b.metoda))) return json({ blad: 'Zła metoda.' }, 400);
  try {
    const w = await get(b.plik, { access: 'private' });
    if (!w || w.statusCode !== 200 || !w.stream) return json({ blad: 'Nie znaleziono wgranego pliku.' }, 404);
    const tresc = await new Response(w.stream).text();
    const u = new URL(String(b.sciezka || ''), 'https://x');
    return await przekazDoGithuba(String(b.metoda), u.pathname.split('/').filter(Boolean).map(decodeURIComponent), u.search, tresc);
  } finally {
    await del(b.plik).catch(() => undefined);
  }
}
