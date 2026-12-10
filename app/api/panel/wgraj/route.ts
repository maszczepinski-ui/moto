// Zgoda na wgranie dużego pliku z panelu prosto do prywatnego magazynu Vercel Blob (tylko dla zalogowanego admina)
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { json, zalogowany } from '@/lib/panel-sesja';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!(await zalogowany(req))) return json({ blad: 'Sesja wygasła – zaloguj się ponownie.' }, 401);
  const body = (await req.json()) as HandleUploadBody;
  try {
    const wynik = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (sciezka) => {
        if (!sciezka.startsWith('panel-wgrane/')) throw new Error('Zła ścieżka.');
        return { maximumSizeInBytes: 150 * 1024 * 1024, addRandomSuffix: true, validUntil: Date.now() + 15 * 60 * 1000 };
      }
    });
    return json(wynik);
  } catch (e) {
    return json({ blad: (e as Error).message }, 400);
  }
}
