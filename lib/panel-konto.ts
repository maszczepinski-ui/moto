// Konto admina panelu: hasło + kod z aplikacji Authenticator (Google Authenticator, Microsoft Authenticator, 2FAS…)
// oraz 10 jednorazowych kodów zapasowych na wypadek zgubienia telefonu.
// Wszystko w bazie Upstash pod kluczem panel:konto. Hasło zapisane jako skrót scrypt (nie da się go odczytać).
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';
import { redis } from '@/lib/magazyn';
import { hash, losowe } from '@/lib/panel-sesja';
import { site } from '@/config/site';

export type Konto = {
  haslo: string; // scrypt: sól$skrót
  sekret: string; // sekret Authenticatora (base32)
  zapasowe: string[]; // skróty niewykorzystanych kodów zapasowych
  ostatniKrok?: number; // ostatnio użyty kod z aplikacji – ten sam kod nie zadziała drugi raz
  zmieniono: string;
};

const K = {
  konto: 'panel:konto',
  etap: (id: string) => `panel:etap:${id}`,
  nowe: (id: string) => `panel:nowe:${id}`
};

export const MIN_DLUGOSC_HASLA = 12;

export async function wezKonto(): Promise<Konto | null> {
  const [j] = await redis([['GET', K.konto]]);
  try {
    return j ? (JSON.parse(String(j)) as Konto) : null;
  } catch {
    return null;
  }
}
export async function zapiszKonto(k: Konto) {
  await redis([['SET', K.konto, JSON.stringify(k)]]);
}

const rowne = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

// ---------- hasło ----------

const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export function skrotHasla(haslo: string) {
  const sol = randomBytes(16).toString('base64url');
  return `${sol}$${scryptSync(haslo.normalize('NFC'), sol, 64, SCRYPT).toString('base64url')}`;
}
export function sprawdzHaslo(haslo: string, zapisane: string) {
  const [sol, skrot] = zapisane.split('$');
  if (!sol || !skrot) return false;
  return rowne(scryptSync(String(haslo).normalize('NFC'), sol, 64, SCRYPT).toString('base64url'), skrot);
}
export function bladHasla(haslo: string): string | null {
  if (typeof haslo !== 'string' || haslo.length < MIN_DLUGOSC_HASLA) return `Hasło musi mieć co najmniej ${MIN_DLUGOSC_HASLA} znaków.`;
  if (haslo.length > 200) return 'Hasło jest za długie.';
  if (new Set(haslo).size < 5) return 'Hasło jest za proste.';
  return null;
}

// ---------- kod z aplikacji (TOTP, 6 cyfr co 30 sekund) ----------

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function doBase32(buf: Buffer) {
  let bity = '';
  for (const b of buf) bity += b.toString(2).padStart(8, '0');
  let w = '';
  for (let i = 0; i + 5 <= bity.length; i += 5) w += B32[parseInt(bity.slice(i, i + 5), 2)];
  return w;
}
function zBase32(t: string) {
  let bity = '';
  for (const c of t.replace(/=+$/, '').toUpperCase()) bity += B32.indexOf(c).toString(2).padStart(5, '0');
  const bajty = [];
  for (let i = 0; i + 8 <= bity.length; i += 8) bajty.push(parseInt(bity.slice(i, i + 8), 2));
  return Buffer.from(bajty);
}
function kodTotp(sekret: string, krok: number) {
  const licznik = Buffer.alloc(8);
  licznik.writeBigUInt64BE(BigInt(krok));
  const h = createHmac('sha1', zBase32(sekret)).update(licznik).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
export const nowySekret = () => doBase32(randomBytes(20));

/** Zwraca numer kroku czasu, jeśli kod pasuje (z tolerancją ±30 s na różnicę zegarów), inaczej null */
export function sprawdzTotp(sekret: string, kod: string, ostatniKrok = 0): number | null {
  if (!/^\d{6}$/.test(kod)) return null;
  const teraz = Math.floor(Date.now() / 30000);
  for (const d of [0, -1, 1]) {
    const krok = teraz + d;
    if (krok > ostatniKrok && rowne(kodTotp(sekret, krok), kod)) return krok;
  }
  return null;
}

/** Komunikat po złym kodzie – osobno, gdy kod był dobry, ale już użyty (trzeba poczekać na nowy) */
export function komunikatZlegoKodu(konto: Konto, wpisany: string) {
  const kod = String(wpisany || '').trim();
  if (/^\d{6}$/.test(kod) && sprawdzTotp(konto.sekret, kod, 0)) return 'Ten kod był już użyty. Poczekaj kilka sekund, aż aplikacja pokaże nowy, i wpisz go.';
  return 'Kod z aplikacji jest nieprawidłowy. Wpisz aktualny kod (zmienia się co 30 sekund).';
}

/** Obrazek QR do zeskanowania w aplikacji Authenticator */
export async function qrAuthenticatora(sekret: string) {
  const email = process.env.PANEL_EMAIL || 'admin';
  const adres = `otpauth://totp/${encodeURIComponent(`${site.name}:${email}`)}?secret=${sekret}&issuer=${encodeURIComponent(site.name)}&algorithm=SHA1&digits=6&period=30`;
  return QRCode.toDataURL(adres, { margin: 1, width: 240 });
}

// ---------- kody zapasowe ----------

export function noweKodyZapasowe() {
  const znaki = 'abcdefghjkmnpqrstuvwxyz23456789';
  const kody = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => znaki[randomInt(znaki.length)]).join('').replace(/(.{5})/, '$1-'));
  return { kody, skroty: kody.map((k) => hash(k.replace(/-/g, ''))) };
}

/** Sprawdza kod z aplikacji albo kod zapasowy. Zapisuje zużycie w koncie. Zwraca opis albo null. */
export async function sprawdzDrugiKrok(konto: Konto, wpisany: string): Promise<string | null> {
  const kod = String(wpisany || '').trim().toLowerCase().replace(/[\s-]/g, '');
  const krok = sprawdzTotp(konto.sekret, kod, konto.ostatniKrok);
  if (krok) {
    konto.ostatniKrok = krok;
    await zapiszKonto(konto);
    return 'kod z aplikacji';
  }
  const i = kod.length === 10 ? konto.zapasowe.findIndex((h) => rowne(h, hash(kod))) : -1;
  if (i >= 0) {
    konto.zapasowe.splice(i, 1);
    await zapiszKonto(konto);
    return `kod zapasowy (zostało ${konto.zapasowe.length})`;
  }
  return null;
}

// ---------- etapy logowania i ustawiania ----------

/** Po dobrym haśle dostajesz 5 minut na wpisanie kodu z aplikacji */
export async function zapiszEtap(): Promise<string> {
  const id = losowe(24);
  await redis([['SET', K.etap(id), '1', 'EX', 5 * 60]]);
  return id;
}
export async function etapWazny(id: string): Promise<boolean> {
  if (!id || id.length > 60) return false;
  const [w] = await redis([['GET', K.etap(id)]]);
  return !!w;
}
export async function usunEtap(id: string) {
  await redis([['DEL', K.etap(id)]]);
}

/** Nowe ustawienia (hasło i/lub sekret) czekające na potwierdzenie kodem z aplikacji – 15 minut */
export type NoweUstawienia = { haslo: string; sekret: string; zachowajZapasowe?: boolean };
export async function zapiszNowe(n: NoweUstawienia): Promise<string> {
  const id = losowe(24);
  await redis([['SET', K.nowe(id), JSON.stringify(n), 'EX', 15 * 60]]);
  return id;
}
export async function wezNowe(id: string): Promise<NoweUstawienia | null> {
  if (!id || id.length > 60) return null;
  const [j] = await redis([['GET', K.nowe(id)]]);
  try {
    return j ? (JSON.parse(String(j)) as NoweUstawienia) : null;
  } catch {
    return null;
  }
}
export async function usunNowe(id: string) {
  await redis([['DEL', K.nowe(id)]]);
}

export const rowneEmaile = (a: string) => String(a || '').trim().toLowerCase() === String(process.env.PANEL_EMAIL || '').trim().toLowerCase();
