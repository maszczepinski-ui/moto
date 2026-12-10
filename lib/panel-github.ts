// Przekazywanie zapytań panelu do API GitHuba z tokenem z Vercela (PANEL_GITHUB_TOKEN) – tylko do repozytorium strony.
import { json } from '@/lib/panel-sesja';
import { site } from '@/config/site';

// PANEL_GITHUB_URL – tylko do testów na komputerze (udawany GitHub)
export async function przekazDoGithuba(metoda: string, segmenty: string[], zapytanie: string, body?: BodyInit | null) {
  if (!segmenty.length || segmenty.some((s) => !s || s === '.' || s === '..')) return json({ blad: 'Zła ścieżka.' }, 400);
  const adres = `${process.env.PANEL_GITHUB_URL || 'https://api.github.com'}/repos/${site.githubRepo}/${segmenty.map(encodeURIComponent).join('/')}${zapytanie}`;
  let r: Response;
  try {
    r = await fetch(adres, {
      method: metoda,
      headers: {
        Authorization: `Bearer ${process.env.PANEL_GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body || undefined,
      cache: 'no-store'
    });
  } catch {
    return json({ blad: 'Brak połączenia z GitHubem.' }, 502);
  }
  // 401 od GitHuba = zły token w Vercelu (nie wylogowanie) – zwracamy inny kod, żeby panel pokazał właściwy komunikat
  if (r.status === 401) return json({ blad: 'Token GitHub w Vercelu (PANEL_GITHUB_TOKEN) jest nieprawidłowy albo wygasł. Wygeneruj nowy i podmień go w Vercelu.' }, 502);
  return new Response(r.status === 204 ? null : r.body, {
    status: r.status,
    headers: { 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' }
  });
}
