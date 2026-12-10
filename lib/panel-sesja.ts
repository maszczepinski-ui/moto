// Logowanie do panelu admina – bez tokenu w przeglądarce.
// Token GitHub siedzi tylko w Vercelu (PANEL_GITHUB_TOKEN). Admin loguje się odciskiem palca / Face ID (passkey)
// albo kodem wysłanym na e-mail (PANEL_EMAIL). Po zalogowaniu przeglądarka dostaje ciasteczko sesji
// (httpOnly – skrypty na stronie go nie widzą), a sesja jest zapisana w bazie Upstash.
//
// Zmienne w Vercelu:
//   PANEL_GITHUB_TOKEN – token GitHub z prawem zapisu do repozytorium strony (ten sam, którym logowałeś się wcześniej)
//   PANEL_EMAIL        – Twój adres e-mail: tylko na niego przychodzą kody logowania
//   (korzysta też z już ustawionych: RESEND_API_KEY, MAIL_OD i bazy Upstash)
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { redis } from '@/lib/magazyn';

export const CIASTKO = 'panel_sesja';
const CIASTKO_URZ = 'panel_urz';
export const DNI_SESJI = 30;
const SEK_SESJI = DNI_SESJI * 86400;
const MAKS_PROB = 5; // błędne próby logowania z jednego adresu…
const BLOKADA_SEK = 15 * 60; // …blokują logowanie na 15 minut

const K = {
  sesja: (id: string) => `panel:sesja:${id}`,
  sesje: 'panel:sesje',
  urzadzenia: 'panel:urzadzenia',
  kod: 'panel:kod',
  kodProby: 'panel:kod:proby',
  wysylki: 'panel:kod:wysylki',
  proby: (ip: string) => `panel:proby:${ip}`,
  klucze: 'panel:klucze',
  wyzwanie: (id: string) => `panel:wyzwanie:${id}`
};

export const json = (d: unknown, status = 200, ciastkaDoUstawienia: string[] = []) => {
  const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  ciastkaDoUstawienia.forEach((c) => h.append('Set-Cookie', c));
  return new Response(JSON.stringify(d), { status, headers: h });
};

export const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const losowe = (n = 32) => randomBytes(n).toString('base64url');

export function konfiguracjaPanelu() {
  const brak: string[] = [];
  if (!process.env.PANEL_GITHUB_TOKEN) brak.push('PANEL_GITHUB_TOKEN');
  if (!process.env.PANEL_EMAIL) brak.push('PANEL_EMAIL');
  if (!process.env.RESEND_API_KEY) brak.push('RESEND_API_KEY');
  if (!process.env.MAIL_OD) brak.push('MAIL_OD');
  if (process.env.NODE_ENV === 'production' && !(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL)) brak.push('baza Upstash');
  return brak;
}

function ciastka(req: Request): Record<string, string> {
  const wynik: Record<string, string> = {};
  (req.headers.get('cookie') || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > 0) wynik[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return wynik;
}

const bezpieczne = (req: Request) => new URL(req.url).protocol === 'https:';
function ustawCiastko(req: Request, nazwa: string, wartosc: string, sek: number) {
  return `${nazwa}=${wartosc}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sek}${bezpieczne(req) ? '; Secure' : ''}`;
}

export function adresIp(req: Request) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'nieznany';
}

/** Nazwa urządzenia do maila z ostrzeżeniem, np. „iPhone · Safari” */
function nazwaUrzadzenia(req: Request) {
  const ua = req.headers.get('user-agent') || '';
  const sys = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'nieznany system';
  const prz = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'przeglądarka';
  return `${sys} · ${prz}`;
}

// ---------- sesja ----------

/** Czy zapytanie przyszło od zalogowanego admina. Przy zmianach (POST/PUT/…) wymagamy też nagłówka x-panel – ochrona przed podrobionymi formularzami. */
export async function zalogowany(req: Request): Promise<boolean> {
  const id = ciastka(req)[CIASTKO];
  if (!id || id.length > 100) return false;
  if (!['GET', 'HEAD'].includes(req.method) && req.headers.get('x-panel') !== '1') return false;
  try {
    const [s] = await redis([['GET', K.sesja(hash(id))]]);
    return !!s;
  } catch {
    return false;
  }
}

/** Tworzy sesję po udanym logowaniu; zwraca nagłówki Set-Cookie. Wysyła mail, gdy to nowe urządzenie. */
export async function utworzSesje(req: Request, sposob: string): Promise<string[]> {
  const id = losowe();
  const h = hash(id);
  const opis = JSON.stringify({ sposob, urzadzenie: nazwaUrzadzenia(req), od: new Date().toISOString() });
  await redis([
    ['SET', K.sesja(h), opis, 'EX', SEK_SESJI],
    ['SADD', K.sesje, h],
    ['DEL', K.proby(adresIp(req))]
  ]);

  let urz = ciastka(req)[CIASTKO_URZ];
  const znane = urz ? ((await redis([['SMEMBERS', K.urzadzenia]]))[0] as string[]) || [] : [];
  if (!urz || !znane.includes(hash(urz))) {
    urz = losowe(16);
    await redis([['SADD', K.urzadzenia, hash(urz)]]);
    await wyslijMailPanelu(
      'Nowe logowanie do panelu MotoRaport',
      `Ktoś zalogował się do panelu admina z nowego urządzenia: ${nazwaUrzadzenia(req)} (${sposob}), ${new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })}.\n\nJeśli to Ty – wszystko w porządku. Jeśli nie – wejdź do panelu → Ustawienia → Logowanie i kliknij „Wyloguj wszystkie urządzenia”, a potem usuń nieznane klucze.`
    ).catch(() => undefined);
  }
  return [ustawCiastko(req, CIASTKO, id, SEK_SESJI), ustawCiastko(req, CIASTKO_URZ, urz, 400 * 86400)];
}

export async function wyloguj(req: Request) {
  const id = ciastka(req)[CIASTKO];
  if (id) await redis([['DEL', K.sesja(hash(id))], ['SREM', K.sesje, hash(id)]]).catch(() => undefined);
  return [ustawCiastko(req, CIASTKO, '', 0)];
}

export async function wylogujWszystkich(req: Request) {
  const [lista] = await redis([['SMEMBERS', K.sesje]]);
  const ids = (lista as string[]) || [];
  await redis([...ids.map((h) => ['DEL', K.sesja(h)]), ['DEL', K.sesje], ['DEL', K.urzadzenia]]);
  return [ustawCiastko(req, CIASTKO, '', 0)];
}

// ---------- blokada po błędnych próbach ----------

export async function zablokowany(req: Request) {
  const [n] = await redis([['GET', K.proby(adresIp(req))]]);
  return Number(n || 0) >= MAKS_PROB;
}
export async function zlaProba(req: Request) {
  await redis([['INCR', K.proby(adresIp(req))], ['EXPIRE', K.proby(adresIp(req)), BLOKADA_SEK]]);
}
export const KOMUNIKAT_BLOKADY = 'Za dużo nieudanych prób. Logowanie z tego miejsca jest zablokowane na 15 minut.';

// ---------- kod na e-mail ----------

async function wyslijMailPanelu(temat: string, tekst: string) {
  const r = await fetch(process.env.RESEND_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_OD, to: [process.env.PANEL_EMAIL], subject: temat, text: tekst }),
    cache: 'no-store'
  });
  if (!r.ok) throw new Error(`Resend: błąd ${r.status}`);
}

/** Wysyła 6-cyfrowy kod na PANEL_EMAIL. Najwyżej 3 kody na 15 minut. */
export async function wyslijKod(req: Request): Promise<string | null> {
  const [n] = await redis([['INCR', K.wysylki], ['EXPIRE', K.wysylki, 15 * 60]]);
  if (Number(n) > 3) return 'Wysłano już 3 kody. Odczekaj 15 minut albo użyj ostatniego kodu z maila.';
  const kod = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await redis([['SET', K.kod, hash(kod), 'EX', 10 * 60], ['DEL', K.kodProby]]);
  await wyslijMailPanelu(
    `Kod logowania do panelu: ${kod}`,
    `Twój kod logowania do panelu MotoRaport: ${kod}\n\nKod działa 10 minut i tylko raz. Urządzenie: ${nazwaUrzadzenia(req)}.\nJeśli to nie Ty prosiłeś o kod – nic nie rób, bez kodu nikt się nie zaloguje.`
  );
  return null;
}

/** Sprawdza kod. Po 5 błędnych wpisaniach kod przestaje działać. */
export async function sprawdzKod(kod: string): Promise<boolean> {
  if (!/^\d{6}$/.test(kod)) return false;
  const [zapisany, proby] = await redis([['GET', K.kod], ['INCR', K.kodProby]]);
  if (!zapisany || Number(proby) > MAKS_PROB) {
    await redis([['DEL', K.kod]]);
    return false;
  }
  const a = Buffer.from(String(zapisany));
  const b = Buffer.from(hash(kod));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  await redis([['DEL', K.kod], ['DEL', K.kodProby], ['DEL', K.wysylki]]);
  return true;
}

export function ukrytyEmail() {
  const e = process.env.PANEL_EMAIL || '';
  const [l, d] = e.split('@');
  return l && d ? `${l.slice(0, 2)}${'•'.repeat(Math.max(1, l.length - 2))}@${d}` : '';
}

// ---------- klucze passkey (odcisk palca / Face ID) ----------

export type Klucz = { id: string; publiczny: string; licznik: number; transporty?: string[]; nazwa: string; dodano: string; uzyto?: string };

export async function klucze(): Promise<Klucz[]> {
  const [j] = await redis([['GET', K.klucze]]);
  try {
    return j ? (JSON.parse(String(j)) as Klucz[]) : [];
  } catch {
    return [];
  }
}
export async function zapiszKlucze(lista: Klucz[]) {
  await redis([['SET', K.klucze, JSON.stringify(lista)]]);
}

export async function zapiszWyzwanie(wyzwanie: string): Promise<string> {
  const id = losowe(16);
  await redis([['SET', K.wyzwanie(id), wyzwanie, 'EX', 5 * 60]]);
  return id;
}
export async function wezWyzwanie(id: string): Promise<string | null> {
  if (!id || id.length > 60) return null;
  const [w] = await redis([['GET', K.wyzwanie(id)], ['DEL', K.wyzwanie(id)]]);
  return w ? String(w) : null;
}

/** Domena i adres strony dla passkey (moto-raport.pl działa też dla www.) */
export function strona(req: Request, nazwaUrz = false) {
  const u = new URL(req.url);
  const host = (req.headers.get('x-forwarded-host') || u.host).split(',')[0].trim();
  const proto = (req.headers.get('x-forwarded-proto') || u.protocol.replace(':', '')).split(',')[0].trim();
  return { rpID: host.replace(/:\d+$/, '').replace(/^www\./, ''), origin: `${proto}://${host}`, ...(nazwaUrz ? { urzadzenie: nazwaUrzadzenia(req) } : {}) };
}
