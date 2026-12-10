// Logowanie kodem z e-maila: POST {} – wyślij kod, POST { kod } – sprawdź kod i zaloguj
import { json, konfiguracjaPanelu, wyslijKod, sprawdzKod, utworzSesje, zablokowany, zlaProba, KOMUNIKAT_BLOKADY } from '@/lib/panel-sesja';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (req.headers.get('x-panel') !== '1') return json({ blad: 'Złe zapytanie.' }, 400);
  if (konfiguracjaPanelu().length) return json({ blad: 'Logowanie nie jest jeszcze ustawione w Vercelu.' }, 503);
  if (await zablokowany(req)) return json({ blad: KOMUNIKAT_BLOKADY }, 429);
  const body = (await req.json().catch(() => ({}))) as { kod?: string };
  try {
    if (!body.kod) {
      const blad = await wyslijKod(req);
      return blad ? json({ blad }, 429) : json({ ok: true });
    }
    if (!(await sprawdzKod(String(body.kod).trim()))) {
      await zlaProba(req);
      return json({ blad: 'Kod jest nieprawidłowy albo wygasł.' }, 401);
    }
    return json({ ok: true }, 200, await utworzSesje(req, 'kod z e-maila'));
  } catch {
    return json({ blad: 'Nie udało się wysłać maila. Spróbuj za chwilę.' }, 502);
  }
}
