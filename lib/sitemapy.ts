import { DZIALY, STRONY_PRODUKTOW } from '@/lib/akcesoria';
import { MIN_OFERT_GOOGLE, indeksOpon, liczbaOfert, wszystkieRozmiary } from '@/lib/opony-dobor';
import { PORADNIKI, dataAktualizacji } from '@/lib/poradniki';
import { opublikowaneAktualnosci, aktualnosciTypu, TYPY, TYPY_NEWSOW, type TypAktualnosci } from '@/lib/aktualnosci';
// Mapy strony dla Google: indeks (/sitemap.xml) + mapy tematyczne (/sitemaps/*.xml), max 5000 adresów w pliku
import { getAllModels } from '@/lib/models';
import { listaWojewodztw, rankingi, marki } from '@/lib/dane';
import { site } from '@/config/site';
import { wszystkiePary } from '@/lib/porownania';
import { KODY } from '@/lib/kody-bledow';
import { opublikowane } from '@/lib/wpisy';
import { rankingiZProduktami } from '@/lib/produkty';
import { wszystkieTrasy } from '@/lib/miasta';
import { PREDKOSC } from '@/lib/mandaty';
import { JEZYKI_OBCE, PORADNIKI_ADRES } from '@/lib/jezyki';
import { adresPoradnika, hreflang, poradnikiObce } from '@/lib/tlumaczenia';
import { ADRESY_NARZEDZI } from '@/lib/tlumaczenia/narzedzia';
import { sklepAktywny } from '@/lib/sklep/konfiguracja';
import { ocenyKarty } from '@/lib/plusy-minusy';
import { porownanieWGoogle, zakupWGoogle } from '@/lib/indeksowanie';
import { adresyNarzedzi } from '@/lib/narzedzia/mapa';

const LIMIT = 5000;
interface Adres {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: number;
}

/** Data ostatniej zmiany karty – uwzględnia też zatwierdzone „Plusy i minusy”, żeby Google szybciej odwiedził zmienione karty */
function ostatniaZmiana(m: ReturnType<typeof getAllModels>[number]): string | undefined {
  const daty = [m.dataAktualizacji, ...ocenyKarty(m).map((o) => o.aktualizacja)].filter(Boolean) as string[];
  return daty.sort().pop();
}

function grupy(): Record<string, Adres[]> {
  const modele = getAllModels().sort((a, b) => b.cepik.liczbaWPolsce - a.cepik.liczbaWPolsce);
  const karty = (lista: typeof modele, priorytet: number) =>
    lista.map((m) => ({ loc: m.adres, lastmod: ostatniaZmiana(m), changefreq: 'monthly', priority: priorytet }));
  const out: Record<string, Adres[]> = {
    strony: [
      { loc: '/', changefreq: 'weekly', priority: 1 },
      { loc: '/marki/', changefreq: 'monthly', priority: 0.9 },
      { loc: '/wojewodztwa/', changefreq: 'monthly', priority: 0.7 },
      { loc: '/rankingi/', changefreq: 'monthly', priority: 0.7 },
      { loc: '/rynek/', changefreq: 'monthly', priority: 0.7 },
      { loc: '/porownaj/', changefreq: 'monthly', priority: 0.6 },
      { loc: '/metodologia/', changefreq: 'monthly', priority: 0.4 },
      { loc: '/linki/', changefreq: 'weekly', priority: 0.4 },
      { loc: '/prywatnosc/', changefreq: 'yearly', priority: 0.2 },
      ...listaWojewodztw.map((w) => ({ loc: `/wojewodztwa/${w.slug}/`, changefreq: 'monthly', priority: 0.6 })),
      ...rankingi.map((r) => ({ loc: `/rankingi/${r.id}/`, changefreq: 'monthly', priority: 0.6 }))
    ],
    marki: marki.map((m) => ({ loc: `/marki/${m.slug}/`, changefreq: 'monthly', priority: 0.8 })),
    generacje: karty(modele.filter((m) => !m.wszystkieGeneracje), 0.8),
    tresci: [
      ...(opublikowane().length ? [{ loc: '/filmy/', changefreq: 'weekly', priority: 0.8 }] : []),
      ...opublikowane().map((w) => ({ loc: `/filmy/${w.slug}/`, lastmod: w.opublikowano, changefreq: 'monthly', priority: 0.7 })),
      ...(rankingiZProduktami().length ? [{ loc: '/polecane/', changefreq: 'weekly', priority: 0.7 }] : []),
      ...rankingiZProduktami().map((r) => ({ loc: `/polecane/${r.id}/`, changefreq: 'weekly', priority: 0.6 }))
    ],
    zakup: [
      { loc: '/asystent-zakupu/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/sprawdz-vin/', changefreq: 'monthly', priority: 0.7 },
      { loc: '/ubezpieczenie-oc/', changefreq: 'monthly', priority: 0.8 },
      // strona Niezbędnika trafia do mapy dopiero, gdy sklep działa (wcześniej ma „noindex”)
      ...(sklepAktywny() ? [{ loc: '/niezbednik/', changefreq: 'monthly', priority: 0.8 }] : []),
      // darmowy test kosztorysu działa zawsze, więc strona po szkodzie jest w mapie od razu
      { loc: '/po-szkodzie/', changefreq: 'monthly', priority: 0.8 },
      ...modele.filter(zakupWGoogle).map((m) => ({ loc: `${m.adres}zakup/`, lastmod: m.dataAktualizacji, changefreq: 'monthly', priority: 0.6 }))
    ],
    kierowca: [
      { loc: '/koszt-trasy/', changefreq: 'weekly', priority: 0.8 },
      { loc: '/ladowarki/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/fotoradary/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/mandaty/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/przypomnienia/', changefreq: 'monthly', priority: 0.6 },
      { loc: '/opony/', changefreq: 'monthly', priority: 0.8 },
      ...DZIALY.map((d) => ({ loc: `/akcesoria/${d.slug}/`, lastmod: d.aktualizacja, changefreq: 'monthly', priority: 0.7 })),
      ...STRONY_PRODUKTOW.map((x) => ({ loc: `/akcesoria/${x.dzial}/${x.slug}/`, lastmod: x.aktualizacja, changefreq: 'monthly', priority: 0.6 })),
      { loc: '/dobor-opon/', lastmod: indeksOpon().aktualizacja || undefined, changefreq: 'daily', priority: 0.8 },
      ...wszystkieRozmiary()
        .filter((x) => liczbaOfert(x.info) >= MIN_OFERT_GOOGLE)
        .map((x) => ({ loc: `/dobor-opon/${x.slug}/`, lastmod: indeksOpon().aktualizacja || undefined, changefreq: 'daily', priority: 0.6 })),
      { loc: '/strefy-czystego-transportu/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/kalkulator-akcyzy/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/chinskie-samochody/', changefreq: 'monthly', priority: 0.8 },
      { loc: '/regulamin/', changefreq: 'yearly', priority: 0.2 },
      { loc: '/sklep/', changefreq: 'monthly', priority: 0.5 },
      { loc: '/poradniki/', changefreq: 'monthly', priority: 0.8 },
      ...PORADNIKI.map((p) => ({ loc: `/poradniki/${p.slug}/`, lastmod: dataAktualizacji(p), changefreq: 'monthly', priority: 0.7 })),
      ...PREDKOSC.map((p) => ({ loc: `/mandaty/predkosc/${p.slug}/`, changefreq: 'yearly', priority: 0.6 })),
      ...wszystkieTrasy().map((t) => ({ loc: `/koszt-trasy/${t.id}/`, changefreq: 'monthly', priority: 0.5 }))
    ],
    aktualnosci: opublikowaneAktualnosci().length
      ? [
          { loc: '/aktualnosci/', lastmod: opublikowaneAktualnosci()[0].data, changefreq: 'daily', priority: 0.8 },
          ...(Object.keys(TYPY) as TypAktualnosci[])
            .filter((t) => aktualnosciTypu(t).length)
            .map((t) => ({ loc: `/aktualnosci/${t}/`, lastmod: aktualnosciTypu(t)[0].data, changefreq: 'daily', priority: 0.7 })),
          ...opublikowaneAktualnosci().map((a) => ({ loc: `/aktualnosci/${a.slug}/`, lastmod: a.zaktualizowano || a.data, changefreq: 'monthly', priority: 0.6 }))
        ]
      : [],
    // kalkulatory z działu /kalkulatory/ i ich podstrony (lib/narzedzia/mapa.ts)
    kalkulatory: adresyNarzedzi().map((a) => ({ loc: a.loc, changefreq: 'monthly', priority: a.priority })),
    'kody-bledow': [{ loc: '/kody-bledow/', changefreq: 'monthly', priority: 0.6 }, ...KODY.map((k) => ({ loc: `/kody-bledow/${k.kod.toLowerCase()}/`, changefreq: 'yearly', priority: 0.5 }))]
  };
  // wersje językowe /uk/ i /en/ (tylko przetłumaczone strony)
  out['tlumaczenia'] = JEZYKI_OBCE.flatMap((j) => [
    { loc: `/${j}/`, changefreq: 'weekly', priority: 0.8 },
    { loc: PORADNIKI_ADRES[j], changefreq: 'monthly', priority: 0.7 },
    ...Object.values(ADRESY_NARZEDZI).map((a) => ({ loc: a[j], changefreq: 'monthly', priority: 0.8 })),
    ...poradnikiObce(j).map((p) => ({ loc: adresPoradnika(j, p.slug), lastmod: p.aktualizacja, changefreq: 'monthly', priority: 0.7 }))
  ]);
  const pary = wszystkiePary().filter((p) => porownanieWGoogle(p.id)).map((p) => ({ loc: `/porownaj/${p.id}/`, changefreq: 'monthly', priority: 0.5 }));
  for (let i = 0; i * LIMIT < pary.length; i++) out[`porownania-${i + 1}`] = pary.slice(i * LIMIT, (i + 1) * LIMIT);
  const rodzinne = karty(modele.filter((m) => m.wszystkieGeneracje), 0.7);
  for (let i = 0; i * LIMIT < rodzinne.length || i === 0; i++) out[`modele-${i + 1}`] = rodzinne.slice(i * LIMIT, (i + 1) * LIMIT);
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Mapa newsów w formacie Google News: tylko wpisy z ostatnich 2 dni (tak każe Google).
 * Strona przebudowuje się codziennie i po każdej publikacji, więc lista jest zawsze świeża.
 */
function newsyZOstatnichDni() {
  const granica = new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  return opublikowaneAktualnosci().filter((a) => TYPY_NEWSOW.includes(a.typ) && a.data >= granica);
}

function newsyXml(): string {
  const wpisy = newsyZOstatnichDni()
    .map(
      (a) =>
        `<url><loc>${esc(`${site.url}/aktualnosci/${a.slug}/`)}</loc><news:news><news:publication><news:name>${esc(site.name)}</news:name><news:language>pl</news:language></news:publication><news:publication_date>${a.data}</news:publication_date><news:title>${esc(a.tytul)}</news:title></news:news></url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${wpisy}\n</urlset>\n`;
}

export function plikiMap(): string[] {
  const pliki = Object.entries(grupy())
    .filter(([, v]) => v.length > 0)
    .map(([k]) => `${k}.xml`);
  return newsyZOstatnichDni().length ? [...pliki, 'newsy.xml'] : pliki;
}


/** Wersje językowe adresu (hreflang) – Google odczytuje je także z mapy strony */
function alternatywy(loc: string): string {
  const h = hreflang(loc);
  if (!h) return '';
  return Object.entries(h)
    .map(([j, url]) => `<xhtml:link rel="alternate" hreflang="${j}" href="${esc(url)}"/>`)
    .join('');
}

export function mapaXml(plik: string): string | null {
  if (plik === 'newsy.xml') return newsyXml();
  const lista = grupy()[plik.replace(/\.xml$/, '')];
  if (!lista) return null;
  const wpisy = lista
    .map(
      (a) =>
        `<url><loc>${esc(site.url + a.loc)}</loc>${a.lastmod ? `<lastmod>${a.lastmod}</lastmod>` : ''}${a.changefreq ? `<changefreq>${a.changefreq}</changefreq>` : ''}${
          a.priority !== undefined ? `<priority>${a.priority.toFixed(1)}</priority>` : ''
        }${alternatywy(a.loc)}</url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${wpisy}\n</urlset>\n`;
}

export function indeksXml(): string {
  const dzis = new Date().toISOString().slice(0, 10);
  const wpisy = plikiMap()
    .map((p) => `<sitemap><loc>${site.url}/sitemaps/${p}</loc><lastmod>${dzis}</lastmod></sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${wpisy}\n</sitemapindex>\n`;
}

/** Do panelu: ile adresów jest w mapie strony i w ilu plikach */
export function podsumowanieMap() {
  const g = Object.entries(grupy()).filter(([, v]) => v.length > 0);
  return { plikow: g.length, adresow: g.reduce((s, [, v]) => s + v.length, 0), pliki: g.map(([k, v]) => ({ plik: `${k}.xml`, adresow: v.length })) };
}
