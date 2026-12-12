// Ustawienia logowania dla zalogowanego admina (zakładka „Logowanie”).
//   GET                                                   → ile zostało kodów zapasowych
//   POST { akcja: 'haslo', obecne, nowe, kod }            → zmiana hasła
//   POST { akcja: 'zapasowe', obecne, kod }               → 10 nowych kodów zapasowych (stare przestają działać)
//   POST { akcja: 'authenticator', obecne }               → nowy QR (np. nowy telefon)
//   POST { akcja: 'authenticator-potwierdz', id, kod }    → zapisuje nowy telefon
import { json, zalogowany, zlaProba, zablokowany, KOMUNIKAT_BLOKADY } from '@/lib/panel-sesja';
import { wezKonto, zapiszKonto, sprawdzHaslo, bladHasla, skrotHasla, sprawdzDrugiKrok, noweKodyZapasowe, nowySekret, qrAuthenticatora, zapiszNowe, wezNowe, usunNowe, sprawdzTotp, komunikatZlegoKodu } from '@/lib/panel-konto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Brak dostępu.' }, 401);
  const k = await wezKonto();
  return json({ zapasowe: k?.zapasowe.length ?? 0, zmieniono: k?.zmieniono });
}

export async function POST(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Sesja wygasła – zaloguj się ponownie.' }, 401);
  if (await zablokowany(req)) return json({ blad: KOMUNIKAT_BLOKADY }, 429);
  const b = (await req.json().catch(() => ({}))) as { akcja?: string; obecne?: string; nowe?: string; kod?: string; id?: string };
  const konto = await wezKonto();
  if (!konto) return json({ blad: 'Brak konta.' }, 409);
  const zle = async (blad: string) => {
    await zlaProba(req);
    return json({ blad }, 401);
  };

  if (b.akcja === 'authenticator-potwierdz') {
    const nowe = await wezNowe(String(b.id || ''));
    if (!nowe) return json({ blad: 'Minęło 15 minut. Zacznij od początku.' }, 400);
    const krok = sprawdzTotp(nowe.sekret, String(b.kod || '').trim());
    if (!krok) return zle('Kod się nie zgadza. Wpisz aktualny kod z nowo dodanego konta w aplikacji.');
    konto.sekret = nowe.sekret;
    konto.ostatniKrok = krok;
    konto.zmieniono = new Date().toISOString();
    await zapiszKonto(konto);
    await usunNowe(String(b.id));
    return json({ ok: true });
  }

  if (!sprawdzHaslo(String(b.obecne || ''), konto.haslo)) return zle('Obecne hasło jest nieprawidłowe.');

  if (b.akcja === 'authenticator') {
    const sekret = nowySekret();
    const id = await zapiszNowe({ haslo: konto.haslo, sekret });
    return json({ id, sekret, qr: await qrAuthenticatora(sekret) });
  }

  if (b.akcja === 'haslo' || b.akcja === 'zapasowe') {
    if (b.akcja === 'haslo') {
      const blad = bladHasla(String(b.nowe || ''));
      if (blad) return json({ blad }, 400);
    }
    if (!(await sprawdzDrugiKrok(konto, String(b.kod || '')))) return zle(komunikatZlegoKodu(konto, String(b.kod || '')));
    if (b.akcja === 'haslo') {
      konto.haslo = skrotHasla(String(b.nowe));
      konto.zmieniono = new Date().toISOString();
      await zapiszKonto(konto);
      return json({ ok: true });
    }
    const { kody, skroty } = noweKodyZapasowe();
    konto.zapasowe = skroty;
    await zapiszKonto(konto);
    return json({ ok: true, kody });
  }
  return json({ blad: 'Złe zapytanie.' }, 400);
}
