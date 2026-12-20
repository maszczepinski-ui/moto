// Newsletter „Tydzień w motoryzacji” – raz w tygodniu (piątek rano) e-mail z najnowszymi wpisami z działu Aktualności.
//
// Jak to działa (tak samo jak przypomnienia o OC):
// 1. Ktoś wpisuje e-mail → zapisujemy wpis NIEPOTWIERDZONY (znika sam po 7 dniach) i wysyłamy link potwierdzający.
// 2. Kliknięcie linku potwierdza zapis (podwójna zgoda – dobra praktyka RODO, chroni przed zapisywaniem cudzych adresów).
// 3. W piątek automat (Vercel Cron, plik vercel.json) wysyła przegląd newsów z ostatnich 7 dni. Brak nowych wpisów = brak e-maila.
// 4. Każdy e-mail ma link „wypisz się” – usuwa adres od razu.
//
// Potrzebne są te same ustawienia w Vercel co dla przypomnień: RESEND_API_KEY, PRZYPOMNIENIA_NADAWCA, CRON_SECRET i baza Upstash.
// Resend za darmo: 100 e-maili dziennie / 3000 miesięcznie – przy większej liczbie zapisanych trzeba płatnego planu.

import { createHash, randomBytes } from 'crypto';
import { redis } from '@/lib/magazyn';
import { site } from '@/config/site';
import { przypomnieniaWlaczone, poprawnyEmail, poprawnyToken } from '@/lib/przypomnienia';
import { opublikowaneAktualnosci, TYPY } from '@/lib/aktualnosci';

export { poprawnyEmail, poprawnyToken };
export const newsletterWlaczony = przypomnieniaWlaczone;

interface Zapis {
  email: string;
  potwierdzone: boolean;
  utworzono: string;
}

const K = (t: string) => `nl:${t}`;
const K_LISTA = 'nl:wszyscy';
const K_EMAIL = (e: string) => `nl:email:${createHash('sha256').update(e).digest('hex').slice(0, 32)}`;
const K_WYSLANO = (tydzien: string) => `nl:wyslano:${tydzien}`;

async function czytaj(t: string): Promise<Zapis | null> {
  const [w] = await redis([['GET', K(t)]]);
  return w ? (JSON.parse(String(w)) as Zapis) : null;
}

export async function zapiszNowy(email: string): Promise<{ token: string; juzJest: boolean }> {
  const [stary] = await redis([['GET', K_EMAIL(email)]]);
  if (stary) {
    const w = await czytaj(String(stary));
    if (w?.potwierdzone) return { token: String(stary), juzJest: true };
    await usun(String(stary));
  }
  const t = randomBytes(24).toString('base64url');
  const w: Zapis = { email, potwierdzone: false, utworzono: new Date().toISOString().slice(0, 10) };
  await redis([
    ['SET', K(t), JSON.stringify(w), 'EX', 7 * 86400],
    ['SET', K_EMAIL(email), t, 'EX', 7 * 86400]
  ]);
  return { token: t, juzJest: false };
}

export async function potwierdz(t: string): Promise<boolean> {
  const w = await czytaj(t);
  if (!w) return false;
  w.potwierdzone = true;
  await redis([['SET', K(t), JSON.stringify(w)], ['PERSIST', K_EMAIL(w.email)], ['SADD', K_LISTA, t]]);
  return true;
}

export async function usun(t: string): Promise<void> {
  const w = await czytaj(t);
  const pol: (string | number)[][] = [['DEL', K(t)], ['SREM', K_LISTA, t]];
  if (w) pol.push(['DEL', K_EMAIL(w.email)]);
  await redis(pol);
}

// --- e-maile ---

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const adresWypisz = (t: string) => `${site.url}/api/newsletter/wypisz/?t=${t}`;

type Pozycja = { tytul: string; opis: string; url: string; dzial?: string };

function szablon(tytul: string, wstep: string, pozycje: Pozycja[], przycisk: { tekst: string; url: string } | null, wypisz: string) {
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#fff;border-radius:16px;padding:28px">
<p style="margin:0 0 4px;font-size:13px;font-weight:bold;color:#c2410c">${esc(site.name)}</p>
<h1 style="margin:0 0 12px;font-size:22px">${esc(tytul)}</h1>
<p style="margin:0 0 18px;line-height:1.5">${esc(wstep)}</p>
${pozycje
  .map(
    (p) => `<div style="margin:0 0 18px;padding:0 0 16px;border-bottom:1px solid #e2e8f0">
${p.dzial ? `<p style="margin:0 0 4px;font-size:11px;font-weight:bold;text-transform:uppercase;color:#64748b">${esc(p.dzial)}</p>` : ''}
<a href="${esc(p.url)}" style="font-size:17px;font-weight:bold;color:#0f172a;text-decoration:none">${esc(p.tytul)}</a>
<p style="margin:6px 0 0;line-height:1.5;color:#334155">${esc(p.opis)}</p></div>`
  )
  .join('')}
${przycisk ? `<p style="margin:20px 0 0"><a href="${esc(przycisk.url)}" style="display:inline-block;background:#c2410c;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">${esc(przycisk.tekst)}</a></p>` : ''}
</div>
<p style="font-size:12px;color:#64748b;line-height:1.5;margin:16px 4px">Dostajesz tę wiadomość, bo zapisałeś(-aś) się na newsletter ${esc(site.url.replace('https://', ''))}.
<a href="${esc(wypisz)}" style="color:#64748b">Wypisz się</a>.<br>${esc(site.publisher)}</p>
</div></body></html>`;
  const text = [tytul, '', wstep, '', ...pozycje.flatMap((p) => [p.tytul, p.opis, p.url, '']), ...(przycisk ? [`${przycisk.tekst}: ${przycisk.url}`, ''] : []), `Wypisz się: ${wypisz}`].join('\n');
  return { html, text };
}

async function wyslij(do_: string, temat: string, tresc: { html: string; text: string }, wypisz: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.PRZYPOMNIENIA_NADAWCA,
      to: [do_],
      subject: temat,
      html: tresc.html,
      text: tresc.text,
      headers: { 'List-Unsubscribe': `<${wypisz}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
    })
  });
  if (!r.ok) throw new Error(`Wysyłka e-maila nie powiodła się (${r.status})`);
}

export async function wyslijPotwierdzenie(t: string, email: string) {
  await wyslij(
    email,
    'Potwierdź zapis na newsletter MotoRaport',
    szablon(
      'Potwierdź zapis na newsletter',
      'Kliknij przycisk, a w każdy piątek dostaniesz krótki przegląd najważniejszych wiadomości motoryzacyjnych: premiery, akcje serwisowe, zmiany w przepisach. Jeśli to nie Ty – zignoruj tę wiadomość, dane usuniemy same po 7 dniach.',
      [],
      { tekst: 'Potwierdzam zapis', url: `${site.url}/api/newsletter/potwierdz/?t=${t}` },
      adresWypisz(t)
    ),
    adresWypisz(t)
  );
}

/** Numer tygodnia, np. "2026-W51" – żeby nie wysłać dwa razy tego samego wydania */
function tydzien(d = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dzien = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dzien);
  const start = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return `${x.getUTCFullYear()}-W${String(Math.ceil(((x.getTime() - start.getTime()) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}

/** Newsy z ostatnich 7 dni (maks. 8) */
export function wydanie(): Pozycja[] {
  const granica = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  return opublikowaneAktualnosci()
    .filter((a) => a.data >= granica)
    .slice(0, 8)
    .map((a) => ({ tytul: a.tytul, opis: a.lead, url: `${site.url}/aktualnosci/${a.slug}/?utm_source=newsletter&utm_medium=email`, dzial: TYPY[a.typ]?.nazwa }));
}

export async function wyslijTygodniowy(): Promise<{ wyslane: number; bledy: number; pominieto?: string }> {
  const t = tydzien();
  const [juz] = await redis([['GET', K_WYSLANO(t)]]);
  if (juz) return { wyslane: 0, bledy: 0, pominieto: `wydanie ${t} już wysłane` };
  const pozycje = wydanie();
  if (pozycje.length === 0) return { wyslane: 0, bledy: 0, pominieto: 'brak nowych wpisów w tym tygodniu' };
  await redis([['SET', K_WYSLANO(t), '1', 'EX', 30 * 86400]]);
  const [lista] = await redis([['SMEMBERS', K_LISTA]]);
  let wyslane = 0;
  let bledy = 0;
  for (const tok of (lista as string[]) || []) {
    const w = await czytaj(tok);
    if (!w?.potwierdzone) continue;
    try {
      await wyslij(
        w.email,
        `Tydzień w motoryzacji: ${pozycje[0].tytul}`.slice(0, 120),
        szablon('Tydzień w motoryzacji', `Najważniejsze wiadomości z ostatnich 7 dni na ${site.name} (${pozycje.length}).`, pozycje, { tekst: 'Wszystkie aktualności', url: `${site.url}/aktualnosci/` }, adresWypisz(tok)),
        adresWypisz(tok)
      );
      wyslane++;
      await new Promise((r) => setTimeout(r, 600)); // Resend pozwala na ok. 2 e-maile na sekundę
    } catch {
      bledy++;
    }
  }
  return { wyslane, bledy };
}
