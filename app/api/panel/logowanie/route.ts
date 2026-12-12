// Logowanie do panelu w dwóch krokach:
//   1) POST { krok: 'haslo', email, haslo }  → { etap }  (5 minut na krok 2)
//   2) POST { krok: 'kod', etap, kod }       → sesja    (kod z aplikacji Authenticator albo kod zapasowy)
import { json, konfiguracjaPanelu, utworzSesje, zablokowany, zlaProba, KOMUNIKAT_BLOKADY } from '@/lib/panel-sesja';
import { wezKonto, sprawdzHaslo, rowneEmaile, zapiszEtap, etapWazny, usunEtap, sprawdzDrugiKrok, komunikatZlegoKodu } from '@/lib/panel-konto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ZLE_DANE = 'Nieprawidłowy e-mail lub hasło.';

export async function POST(req: Request) {
  if (req.headers.get('x-panel') !== '1') return json({ blad: 'Złe zapytanie.' }, 400);
  if (konfiguracjaPanelu().length) return json({ blad: 'Logowanie nie jest jeszcze ustawione w Vercelu.' }, 503);
  if (await zablokowany(req)) return json({ blad: KOMUNIKAT_BLOKADY }, 429);
  const b = (await req.json().catch(() => ({}))) as { krok?: string; email?: string; haslo?: string; etap?: string; kod?: string };
  const konto = await wezKonto();
  if (!konto) return json({ blad: 'Konto nie jest jeszcze ustawione. Kliknij „Pierwsze ustawienie”.' }, 409);

  if (b.krok === 'haslo') {
    const ok = rowneEmaile(String(b.email)) && sprawdzHaslo(String(b.haslo || ''), konto.haslo);
    if (!ok) {
      await zlaProba(req);
      return json({ blad: ZLE_DANE }, 401);
    }
    return json({ etap: await zapiszEtap() });
  }

  if (b.krok === 'kod') {
    if (!(await etapWazny(String(b.etap || '')))) return json({ blad: 'Minęło 5 minut. Wpisz hasło jeszcze raz.', odNowa: true }, 401);
    const sposob = await sprawdzDrugiKrok(konto, String(b.kod || ''));
    if (!sposob) {
      await zlaProba(req);
      return json({ blad: komunikatZlegoKodu(konto, String(b.kod || '')) }, 401);
    }
    await usunEtap(String(b.etap));
    return json({ ok: true, ...(sposob.startsWith('kod zapasowy') ? { uwaga: `Użyłeś kodu zapasowego – ${sposob.replace('kod zapasowy ', '').replace(/[()]/g, '')}.` } : {}) }, 200, await utworzSesje(req, `hasło + ${sposob}`));
  }
  return json({ blad: 'Złe zapytanie.' }, 400);
}
