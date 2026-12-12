// Pierwsze ustawienie konta i odzyskanie hasła – wymaga kodu z e-maila (PANEL_EMAIL).
//   POST { krok: 'mail' }                                    → wysyła kod na e-mail
//   POST { krok: 'haslo', kodMail, haslo, drugiKrok? }
//        – pierwsze ustawienie: → { id, qr, sekret } (zeskanuj w aplikacji)
//        – nie pamiętam hasła (konto już jest): wymaga też kodu z aplikacji albo zapasowego → nowe hasło i logowanie
//   POST { krok: 'potwierdz', id, kod }                      → zapisuje konto, zwraca 10 kodów zapasowych i loguje
import { json, konfiguracjaPanelu, wyslijKod, sprawdzKod, utworzSesje, zablokowany, zlaProba, KOMUNIKAT_BLOKADY, wylogujWszystkich } from '@/lib/panel-sesja';
import { wezKonto, zapiszKonto, bladHasla, skrotHasla, nowySekret, qrAuthenticatora, zapiszNowe, wezNowe, usunNowe, sprawdzTotp, noweKodyZapasowe, sprawdzDrugiKrok, komunikatZlegoKodu } from '@/lib/panel-konto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (req.headers.get('x-panel') !== '1') return json({ blad: 'Złe zapytanie.' }, 400);
  if (konfiguracjaPanelu().length) return json({ blad: 'Logowanie nie jest jeszcze ustawione w Vercelu.' }, 503);
  if (await zablokowany(req)) return json({ blad: KOMUNIKAT_BLOKADY }, 429);
  const b = (await req.json().catch(() => ({}))) as { krok?: string; kodMail?: string; haslo?: string; drugiKrok?: string; id?: string; kod?: string };
  const konto = await wezKonto();

  try {
    if (b.krok === 'mail') {
      const blad = await wyslijKod(req);
      return blad ? json({ blad }, 429) : json({ ok: true });
    }

    if (b.krok === 'haslo') {
      const zleHaslo = bladHasla(String(b.haslo || ''));
      if (zleHaslo) return json({ blad: zleHaslo }, 400);
      // przy odzyskiwaniu najpierw sprawdzamy kod z aplikacji – kod z maila zostaje ważny, jeśli tu się pomylisz
      if (konto && !b.drugiKrok) return json({ blad: 'Wpisz też kod z aplikacji Authenticator albo kod zapasowy.' }, 400);
      if (!(await sprawdzKod(String(b.kodMail || '').trim()))) {
        await zlaProba(req);
        return json({ blad: 'Kod z maila jest nieprawidłowy albo wygasł. Wyślij nowy.' }, 401);
      }
      if (konto) {
        const sposob = await sprawdzDrugiKrok(konto, String(b.drugiKrok));
        if (!sposob) {
          await zlaProba(req);
          return json({ blad: `${komunikatZlegoKodu(konto, String(b.drugiKrok))} Potem wyślij nowy kod na e-mail.` }, 401);
        }
        konto.haslo = skrotHasla(String(b.haslo));
        konto.zmieniono = new Date().toISOString();
        await zapiszKonto(konto);
        await wylogujWszystkich(req); // zmiana hasła wylogowuje wszystkie inne urządzenia
        return json({ ok: true }, 200, await utworzSesje(req, `nowe hasło + ${sposob}`));
      }
      const sekret = nowySekret();
      const id = await zapiszNowe({ haslo: skrotHasla(String(b.haslo)), sekret });
      return json({ id, sekret, qr: await qrAuthenticatora(sekret) });
    }

    if (b.krok === 'potwierdz') {
      if (konto) return json({ blad: 'Konto jest już ustawione.' }, 409);
      const nowe = await wezNowe(String(b.id || ''));
      if (!nowe) return json({ blad: 'Minęło 15 minut. Zacznij od początku.' }, 400);
      const krok = sprawdzTotp(nowe.sekret, String(b.kod || '').trim());
      if (!krok) {
        await zlaProba(req);
        return json({ blad: 'Kod się nie zgadza. Wpisz aktualny kod z aplikacji (zmienia się co 30 sekund).' }, 401);
      }
      const { kody, skroty } = noweKodyZapasowe();
      await zapiszKonto({ haslo: nowe.haslo, sekret: nowe.sekret, zapasowe: skroty, ostatniKrok: krok, zmieniono: new Date().toISOString() });
      await usunNowe(String(b.id));
      return json({ ok: true, kody }, 200, await utworzSesje(req, 'pierwsze ustawienie'));
    }
  } catch {
    return json({ blad: 'Coś poszło nie tak (np. wysyłka maila). Spróbuj za chwilę.' }, 502);
  }
  return json({ blad: 'Złe zapytanie.' }, 400);
}
