// Dodanie logowania odciskiem palca / Face ID na tym urządzeniu – tylko gdy admin jest już zalogowany
import { generateRegistrationOptions, verifyRegistrationResponse } from '@simplewebauthn/server';
import { json, zalogowany, klucze, zapiszKlucze, zapiszWyzwanie, wezWyzwanie, strona } from '@/lib/panel-sesja';
import { site } from '@/config/site';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
  const lista = await klucze();
  const opcje = await generateRegistrationOptions({
    rpName: `Panel ${site.name}`,
    rpID: strona(req).rpID,
    userName: 'admin',
    userDisplayName: `Admin ${site.name}`,
    attestationType: 'none',
    excludeCredentials: lista.map((k) => ({ id: k.id, transports: k.transporty as never })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }
  });
  return json({ opcje, id: await zapiszWyzwanie(opcje.challenge) });
}

export async function POST(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
  const body = (await req.json().catch(() => ({}))) as { id?: string; odpowiedz?: unknown };
  const wyzwanie = await wezWyzwanie(String(body.id || ''));
  if (!wyzwanie) return json({ blad: 'Czas minął. Spróbuj jeszcze raz.' }, 400);
  const { rpID, origin, urzadzenie } = strona(req, true);
  try {
    const w = await verifyRegistrationResponse({
      response: body.odpowiedz as never,
      expectedChallenge: wyzwanie,
      expectedOrigin: [origin, `https://${rpID}`, `https://www.${rpID}`],
      expectedRPID: rpID,
      requireUserVerification: true
    });
    if (!w.verified || !w.registrationInfo) throw new Error();
    const c = w.registrationInfo.credential;
    const lista = await klucze();
    lista.push({
      id: c.id,
      publiczny: Buffer.from(c.publicKey).toString('base64url'),
      licznik: c.counter,
      transporty: c.transports,
      nazwa: urzadzenie || 'urządzenie',
      dodano: new Date().toISOString()
    });
    await zapiszKlucze(lista);
    return json({ ok: true });
  } catch {
    return json({ blad: 'Nie udało się dodać. Spróbuj jeszcze raz.' }, 400);
  }
}
