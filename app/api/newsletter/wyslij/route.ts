// Piątkowa wysyłka newslettera – uruchamia ją Vercel Cron (plik vercel.json). Bez poprawnego CRON_SECRET nic nie robi.
import { newsletterWlaczony, wyslijTygodniowy } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req: Request) {
  const sekret = process.env.CRON_SECRET;
  if (!sekret || req.headers.get('authorization') !== `Bearer ${sekret}`) return new Response('Brak dostępu', { status: 401 });
  if (!newsletterWlaczony()) return Response.json({ pominieto: 'newsletter wyłączony' });
  return Response.json(await wyslijTygodniowy());
}
