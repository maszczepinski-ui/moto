// Stan logowania do panelu: GET – czy jestem zalogowany, DELETE – wyloguj (?wszystkie=1 – wyloguj wszystkie urządzenia)
import { json, zalogowany, wyloguj, wylogujWszystkich, konfiguracjaPanelu, ukrytyEmail, klucze } from '@/lib/panel-sesja';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const brak = konfiguracjaPanelu();
  const tak = brak.length ? false : await zalogowany(req);
  const lista = brak.length ? [] : await klucze().catch(() => []);
  return json({ zalogowany: tak, brakUstawien: brak, email: ukrytyEmail(), maKlucze: lista.length > 0 });
}

export async function DELETE(req: Request) {
  if (new URL(req.url).searchParams.get('wszystkie') === '1') {
    if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
    return json({ ok: true }, 200, await wylogujWszystkich(req));
  }
  return json({ ok: true }, 200, await wyloguj(req));
}
