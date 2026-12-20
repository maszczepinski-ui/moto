// Zapis na newsletter. Wysyła e-mail z linkiem potwierdzającym (podwójna zgoda).
import { createHash } from 'crypto';
import { redis } from '@/lib/magazyn';
import { newsletterWlaczony, poprawnyEmail, zapiszNowy, wyslijPotwierdzenie } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!newsletterWlaczony()) return json({ blad: 'Newsletter nie jest jeszcze włączony' }, 503);
  if (Number(req.headers.get('content-length') || 0) > 600) return json({ blad: 'Za dużo danych' }, 413);
  let d: Record<string, unknown>;
  try {
    d = await req.json();
  } catch {
    return json({ blad: 'Nieprawidłowe dane' }, 400);
  }
  if (d.strona || Number(d.czas) < 2000) return json({ ok: true }); // pułapka na boty
  const email = String(d.email || '').trim().toLowerCase();
  if (!poprawnyEmail(email)) return json({ blad: 'Sprawdź adres e-mail' }, 400);
  if (d.zgoda !== true) return json({ blad: 'Zaznacz zgodę na otrzymywanie newslettera' }, 400);

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'nieznany';
  const skrot = createHash('sha256').update(`${ip}|${process.env.SPALANIE_SOL || 'moto-format'}`).digest('hex').slice(0, 32);
  try {
    const [licznik] = await redis([['INCR', `limit-nl:${skrot}`], ['EXPIRE', `limit-nl:${skrot}`, 3600]]);
    if (Number(licznik) > 5) return json({ blad: 'Za dużo prób – spróbuj za godzinę' }, 429);
    const { token, juzJest } = await zapiszNowy(email);
    if (!juzJest) await wyslijPotwierdzenie(token, email);
    return json({ ok: true });
  } catch {
    return json({ blad: 'Chwilowy problem – spróbuj za kilka minut' }, 502);
  }
}
