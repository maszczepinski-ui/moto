// Logowanie odciskiem palca / Face ID (passkey): GET – zadanie dla urządzenia, POST – sprawdzenie odpowiedzi i zalogowanie
import { generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { json, konfiguracjaPanelu, klucze, zapiszKlucze, zapiszWyzwanie, wezWyzwanie, strona, utworzSesje, zablokowany, zlaProba, KOMUNIKAT_BLOKADY } from '@/lib/panel-sesja';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  if (konfiguracjaPanelu().length) return json({ blad: 'Logowanie nie jest jeszcze ustawione w Vercelu.' }, 503);
  const lista = await klucze();
  if (!lista.length) return json({ blad: 'Na żadnym urządzeniu nie dodano jeszcze logowania odciskiem palca. Zaloguj się kodem z e-maila.' }, 404);
  const opcje = await generateAuthenticationOptions({
    rpID: strona(req).rpID,
    userVerification: 'required',
    allowCredentials: lista.map((k) => ({ id: k.id, transports: k.transporty as never }))
  });
  return json({ opcje, id: await zapiszWyzwanie(opcje.challenge) });
}

export async function POST(req: Request) {
  if (req.headers.get('x-panel') !== '1') return json({ blad: 'Złe zapytanie.' }, 400);
  if (await zablokowany(req)) return json({ blad: KOMUNIKAT_BLOKADY }, 429);
  const body = (await req.json().catch(() => ({}))) as { id?: string; odpowiedz?: { id?: string } };
  const wyzwanie = await wezWyzwanie(String(body.id || ''));
  const lista = await klucze();
  const klucz = lista.find((k) => k.id === body.odpowiedz?.id);
  if (!wyzwanie || !klucz) {
    await zlaProba(req);
    return json({ blad: 'Nie udało się zalogować. Spróbuj jeszcze raz.' }, 401);
  }
  const { rpID, origin } = strona(req);
  try {
    const w = await verifyAuthenticationResponse({
      response: body.odpowiedz as never,
      expectedChallenge: wyzwanie,
      expectedOrigin: [origin, `https://${rpID}`, `https://www.${rpID}`],
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: { id: klucz.id, publicKey: Buffer.from(klucz.publiczny, 'base64url'), counter: klucz.licznik, transports: klucz.transporty as never }
    });
    if (!w.verified) throw new Error();
    klucz.licznik = w.authenticationInfo.newCounter;
    klucz.uzyto = new Date().toISOString();
    await zapiszKlucze(lista);
  } catch {
    await zlaProba(req);
    return json({ blad: 'Nie udało się zalogować. Spróbuj jeszcze raz.' }, 401);
  }
  return json({ ok: true }, 200, await utworzSesje(req, `odcisk palca / Face ID („${klucz.nazwa}”)`));
}
