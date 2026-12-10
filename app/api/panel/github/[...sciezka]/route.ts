// Pośrednik do API GitHuba dla panelu admina.
// Przeglądarka nie zna tokenu – wysyła zapytanie tutaj, a serwer dokłada token z Vercela (PANEL_GITHUB_TOKEN)
// i przekazuje je dalej, wyłącznie do repozytorium strony.
import { json, zalogowany } from '@/lib/panel-sesja';
import { przekazDoGithuba } from '@/lib/panel-github';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

type Ctx = { params: Promise<{ sciezka: string[] }> };

async function obsluz(req: Request, { params }: Ctx) {
  if (!(await zalogowany(req))) return json({ blad: 'Sesja wygasła – zaloguj się ponownie.' }, 401);
  if (!process.env.PANEL_GITHUB_TOKEN) return json({ blad: 'Brak PANEL_GITHUB_TOKEN w Vercelu.' }, 503);
  const { sciezka } = await params;
  const body = ['GET', 'HEAD', 'DELETE'].includes(req.method) ? null : await req.text();
  return przekazDoGithuba(req.method, sciezka, new URL(req.url).search, body);
}

export { obsluz as GET, obsluz as POST, obsluz as PUT, obsluz as PATCH, obsluz as DELETE };
