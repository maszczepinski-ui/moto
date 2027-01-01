// Zmniejsza wygenerowane obrazki do udostępniania. next/og zapisuje duże PNG (ze zdjęciem w tle nawet 1,5 MB),
// a Vercel liczy opłatę za każdy megabajt w każdej zapisanej wersji strony.
// „paleta” – PNG z ograniczoną liczbą kolorów (mapy, grafiki), „zdjecie” – JPEG (obrazki ze zdjęciem w tle).
export async function mniejszyObraz(obraz: Response, rodzaj: 'paleta' | 'zdjecie'): Promise<Response> {
  const dane = Buffer.from(await obraz.arrayBuffer());
  try {
    // sharp działa tylko podczas budowania; next.config.mjs nie dokłada go do funkcji na serwerze
    const { createRequire } = process.getBuiltinModule('module');
    const sharp = createRequire(`${process.cwd()}/`)('sharp') as (typeof import('sharp'))['default'];
    const s = sharp(dane);
    const wynik = rodzaj === 'zdjecie' ? await s.jpeg({ quality: 85, mozjpeg: true }).toBuffer() : await s.png({ palette: true, quality: 90, effort: 7 }).toBuffer();
    return new Response(new Uint8Array(wynik), { headers: { 'Content-Type': rodzaj === 'zdjecie' ? 'image/jpeg' : 'image/png' } });
  } catch (e) {
    // bez biblioteki sharp zostaje oryginalny, większy obrazek
    console.warn('Obrazek bez zmniejszania:', e);
    return new Response(new Uint8Array(dane), { headers: { 'Content-Type': 'image/png' } });
  }
}
