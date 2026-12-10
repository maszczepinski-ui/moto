// Lista urządzeń z logowaniem odciskiem palca / Face ID i ich usuwanie (DELETE ?id=…)
import { json, zalogowany, klucze, zapiszKlucze } from '@/lib/panel-sesja';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
  return json({ klucze: (await klucze()).map((k) => ({ id: k.id, nazwa: k.nazwa, dodano: k.dodano, uzyto: k.uzyto })) });
}

export async function DELETE(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
  const id = new URL(req.url).searchParams.get('id');
  await zapiszKlucze((await klucze()).filter((k) => k.id !== id));
  return json({ ok: true });
}
