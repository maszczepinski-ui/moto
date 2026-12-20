// Automat: świeże newsy z moto-raport.pl → gotowe posty na Instagram MotoFormat.
//
// Co robi:
// 1. Bierze opublikowane newsy (premiery i wiadomości) z ostatnich 2 dni, których jeszcze nie ma w kolejce social.
// 2. Rysuje grafikę DOKŁADNIE tym samym kodem co panel (lib/social.ts, układ „News”), na zdjęciu z newsa
//    (Wikimedia Commons / zdjęcia prasowe z licencją). Bez zdjęcia – ciemne tło, ten sam układ.
// 3. Zapisuje grafikę w social/media/ i dodaje post do social/kolejka.json ze statusem „gotowy”.
//    Dalej działa zwykły automat planowania w Metricool (zaplanowane zadanie Claude).
//
// Uruchamia go GitHub (plik .github/workflows/social-z-newsow.yml). Ręcznie:
//   npx tsx scripts/social-z-newsow.mts <folder z gałęzią social>
import fs from 'fs';
import path from 'path';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { rysujPost, ustawZasoby, NAZWA_FONTU, typo, type Kolejka, type PostSocial } from '../lib/social.ts';

const KORZEN = process.cwd();
const SOCIAL = path.resolve(process.argv[2] || 'social-wt');
const REPO = process.env.GITHUB_REPOSITORY || 'maszczepinski-ui/moto';
const MAKS_NA_RAZ = 3;
const BAZA_TAGOW = '#motoformat #motoryzacja #samochody #auta #news #motonews';
const DZIALY: Record<string, string> = { premiery: 'Premiera', wiadomosci: 'Z rynku' };

type News = {
  slug: string;
  typ: string;
  tytul: string;
  lead: string;
  data: string;
  status: string;
  marki?: string[];
  zdjecie?: { duze: string; podpis?: string };
};

// czcionka i logo – te same pliki, których używa panel
for (const f of ['jost-latin-wght-normal.woff2', 'jost-latin-ext-wght-normal.woff2']) GlobalFonts.registerFromPath(path.join(KORZEN, 'public/fonts', f), NAZWA_FONTU);
ustawZasoby(
  (async () => {
    const [logoBiale, logoCzarne] = await Promise.all([
      loadImage(path.join(KORZEN, 'public/social/motoformat-logo-biale.svg')),
      loadImage(path.join(KORZEN, 'public/social/motoformat-logo-czarne.svg'))
    ]);
    return { logoBiale, logoCzarne } as unknown as { logoBiale: HTMLImageElement; logoCzarne: HTMLImageElement };
  })()
);

const dzien = (d: Date) => d.toISOString().slice(0, 10);
const granica = dzien(new Date(Date.now() - 2 * 86400000));
const tag = (t: string) => '#' + t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]/g, '');

const plikKolejki = path.join(SOCIAL, 'social/kolejka.json');
const kolejka = JSON.parse(fs.readFileSync(plikKolejki, 'utf8')) as Kolejka;
const juzSa = new Set(kolejka.posty.map((p) => p.id));

const newsy = fs
  .readdirSync(path.join(KORZEN, 'data/aktualnosci'))
  .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(KORZEN, 'data/aktualnosci', f), 'utf8')) as News)
  .filter((a) => a.status === 'opublikowany' && DZIALY[a.typ] && a.data >= granica && !juzSa.has(`n-${a.slug}`))
  .sort((a, b) => a.data.localeCompare(b.data))
  .slice(0, MAKS_NA_RAZ);

if (!newsy.length) {
  console.log('Brak nowych newsów do Instagrama.');
  process.exit(0);
}

for (const a of newsy) {
  const id = `n-${a.slug}`;
  const link = `https://moto-raport.pl/aktualnosci/${a.slug}/`;
  const kredyt = a.zdjecie?.podpis ? `\n\n📷 ${a.zdjecie.podpis}` : '';
  const post: PostSocial = {
    id,
    typ: 'news',
    uklad: 'news',
    format: 'post',
    kat: DZIALY[a.typ],
    tytul: typo(a.tytul),
    tekst: typo(a.lead),
    opis: `${a.lead}\n\nWięcej szczegółów na moto-raport.pl – link w bio.${kredyt}`,
    hashtagi: [BAZA_TAGOW, ...(a.marki || []).slice(0, 3).map(tag)].join(' '),
    wskazowka: '',
    link,
    sieci: ['instagram'],
    status: 'gotowy',
    utworzono: new Date().toISOString()
  };

  let zdjecie: Awaited<ReturnType<typeof loadImage>> | undefined;
  const plikZdjecia = a.zdjecie?.duze ? path.join(KORZEN, 'public', a.zdjecie.duze.replace(/^\//, '')) : '';
  if (plikZdjecia && fs.existsSync(plikZdjecia)) zdjecie = await loadImage(plikZdjecia);

  const plotno = createCanvas(10, 10);
  const [r, m, d] = a.data.split('-');
  await rysujPost(plotno as unknown as HTMLCanvasElement, post, {
    ...(zdjecie ? { zdjecie: zdjecie as unknown as HTMLImageElement } : { tloCiemne: true }),
    data: `${d}.${m}.${r}`
  });
  const sciezka = `social/media/${id}.jpg`;
  fs.mkdirSync(path.join(SOCIAL, 'social/media'), { recursive: true });
  fs.writeFileSync(path.join(SOCIAL, sciezka), await plotno.encode('jpeg', 90));
  post.media = { typ: 'obraz', url: `https://raw.githubusercontent.com/${REPO}/social/${sciezka}`, sciezka };
  kolejka.posty.push(post);
  console.log(`Dodano post: ${a.tytul}${zdjecie ? '' : ' (bez zdjęcia – ciemne tło)'}`);
}

fs.writeFileSync(plikKolejki, JSON.stringify(kolejka, null, 2) + '\n');
