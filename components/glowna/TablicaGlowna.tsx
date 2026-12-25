import Link from 'next/link';
import { ArrowRight, BellRing, Play, TrendingUp } from 'lucide-react';
import rynek from '@/data/rynek-nowych.json';
import { site } from '@/config/site';
import { ZDJECIA, type KluczZdjecia } from '@/config/zdjecia';
import { opublikowaneAktualnosci, bezLamania, TYPY, TYPY_NEWSOW } from '@/lib/aktualnosci';
import { najpopularniejsze } from '@/lib/infografiki';
import { formatDate } from '@/lib/format';
import { linkVin, linkVinOgolny, panelDane, pokazModul } from '@/lib/panel';
import IkonaMenu from '@/components/IkonaMenu';
import type { menuGlowne } from '@/lib/menu';
import PanelVinGlowna from '@/components/glowna/PanelVinGlowna';

// Strona główna w układzie „Tablica” (wybór Marcina 25.12.2026, koncept C):
// kafle na szarym tle, granat i pomarańcz MotoRaportu, duże liczby z rynku, panel VIN zaraz pod górą strony.

export const KAFEL = 'rounded-[28px] bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800';
export const KAFEL_MALY = 'rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800';
const FOKUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-steel-700 dark:focus-visible:outline-rust-300';
const MUTED = 'text-slate-600 dark:text-slate-400';
const liczba = (n: number) => n.toLocaleString('pl-PL');

const wiadomosci = () => opublikowaneAktualnosci().filter((a) => TYPY_NEWSOW.includes(a.typ));
const zastepcze: KluczZdjecia[] = ['atlas', 'trasa', 'glowne', 'mandaty', 'filmy'];

export function NaglowekSekcji({ id, tytul, link, adres }: { id: string; tytul: string; link?: string; adres?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="font-naglowek text-4xl font-bold leading-none text-slate-950 dark:text-white md:text-5xl">
        {tytul}
      </h2>
      {link && adres && (
        <Link href={adres} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-medium text-slate-950 hover:bg-rust-100 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 ${FOKUS}`}>
          {link} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

/** Górna tablica: najważniejsza wiadomość, udział chińskich marek i ranking nowych aut */
export function TablicaGora() {
  const glowna = wiadomosci().find((a) => a.zdjecie);
  const okres = rynek.okresy[rynek.okresy.length - 1];
  const udzial = /^([\d,]+%)\s*(.*)$/.exec(okres.udzialChinskich || '');
  const modele = (okres.modele as [string, number][]).slice(0, 5);
  const max = modele[0]?.[1] || 1;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {glowna && (
        <Link
          href={`/aktualnosci/${glowna.slug}/`}
          className={`group flex flex-col overflow-hidden ${KAFEL} text-slate-950 lg:col-span-7 lg:row-span-2 ${FOKUS}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={glowna.zdjecie!.duze}
            alt={glowna.zdjecie!.alt}
            width={glowna.zdjecie!.szerokosc}
            height={glowna.zdjecie!.wysokosc}
            fetchPriority="high"
            className="aspect-video w-full object-cover"
          />
          <div className="flex flex-1 flex-col p-6 md:p-8">
            <p className="w-fit rounded-full bg-rust-100 px-3 py-1 text-sm font-semibold text-rust-800">{TYPY[glowna.typ].krotko}, {formatDate(glowna.data)}</p>
            <h2 className="mt-4 max-w-[24ch] font-naglowek text-3xl font-bold leading-[1.02] text-balance group-hover:underline md:text-5xl">{bezLamania(glowna.tytul)}</h2>
            {glowna.lead && <p className="mt-3 line-clamp-2 max-w-[60ch] text-lg leading-relaxed text-slate-700">{bezLamania(glowna.lead)}</p>}
            <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-steel-700 px-5 py-3 font-semibold text-white transition-colors group-hover:bg-steel-600">
              Czytaj <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      {udzial && (
        <Link href="/chinskie-samochody/" className={`flex flex-col justify-between rounded-[28px] bg-rust-50 p-6 text-slate-950 ring-1 ring-rust-200 hover:bg-rust-100 md:p-8 lg:col-span-5 ${FOKUS}`}>
          <h2 className="text-lg font-semibold">Chińskie marki w Polsce</h2>
          <div className="mt-6">
            <p className="font-naglowek text-[6.5rem] font-bold leading-[0.8] tabular-nums text-rust-600 md:text-[8rem]">{udzial[1]}</p>
            <p className="mt-4 max-w-[38ch] text-lg leading-snug">udziału w rejestracjach nowych aut osobowych {udzial[2]}.</p>
          </div>
          <p className="mt-4 flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <span>Źródło: {okres.zrodlo.split(' – ')[0]}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-rust-800">Ranking chińskich aut <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
          </p>
        </Link>
      )}

      <section aria-labelledby="ranking-nowych" className={`${KAFEL} p-6 md:p-8 lg:col-span-5`}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="ranking-nowych" className="text-lg font-semibold text-slate-950 dark:text-white">Najczęściej rejestrowane nowe auta</h2>
          <p className={`shrink-0 text-sm ${MUTED}`}>{okres.tytul.toLowerCase()}</p>
        </div>
        <ol className="mt-5 space-y-3">
          {modele.map(([nazwa, ile], i) => (
            <li key={nazwa} className="grid grid-cols-[1.25rem_1fr_auto] items-center gap-3">
              <span className={`text-sm tabular-nums ${MUTED}`}>{i + 1}</span>
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-950 dark:text-white">{nazwa}</p>
                <span aria-hidden="true" className="mt-1 block h-2 rounded-full bg-steel-700 dark:bg-steel-300" style={{ width: `${(ile / max) * 100}%` }} />
              </div>
              <span className="font-naglowek text-lg font-semibold tabular-nums text-slate-950 dark:text-white">{liczba(ile)}</span>
            </li>
          ))}
        </ol>
        <Link href="/rynek/" className={`mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-steel-700 hover:underline dark:text-steel-300 ${FOKUS}`}>
          Cały rynek nowych aut <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

/** Panel carVertical – pokazuje się, gdy w panelu admina jest link partnerski VIN */
export function TablicaVin() {
  const k = { slug: 'strona-glowna-panel', marka: '', model: '' };
  if (!pokazModul('vin', k)) return null;
  const v = panelDane.moduly?.vin;
  const cv = v?.partner === 'carvertical';
  return (
    <PanelVinGlowna
      szablon={linkVin(k)}
      ogolny={linkVinOgolny(k)}
      partner={v?.partner || 'vin'}
      nazwaPartnera={cv ? 'carVertical' : 'raport VIN'}
      kod={v?.kod || ''}
      rabat={v?.rabat || ''}
      karta={k.slug}
      punkty={[
        'Przebieg z kolejnych przeglądów i serwisów',
        'Szkody, naprawy i zdjęcia z dawnych ogłoszeń',
        'Kradzieże i zastawy w kilkudziesięciu krajach',
        'Wersja, wyposażenie i rok produkcji'
      ]}
    />
  );
}

/** Druga linia kafli: wielkość rynku, auta w użyciu, kanał MotoFormat */
export function TablicaLiczby() {
  const okres = rynek.okresy[rynek.okresy.length - 1];
  const flota = najpopularniejsze(3);
  const maxFlota = flota[0]?.liczba || 1;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Link href="/rynek/" className={`${KAFEL} p-6 hover:ring-2 hover:ring-steel-300 md:p-8 ${FOKUS}`}>
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">Rynek nowych aut</h2>
        <p className="mt-4 font-naglowek text-6xl font-bold leading-none tabular-nums text-slate-950 dark:text-white">{liczba(okres.razem)}</p>
        <p className={`mt-3 flex items-center gap-2 ${MUTED}`}>
          <TrendingUp aria-hidden="true" className="h-5 w-5 text-slate-950 dark:text-white" />
          <span>
            <strong className="tabular-nums text-slate-950 dark:text-white">
              {okres.zmianaRdR >= 0 ? '+' : ''}
              {String(okres.zmianaRdR).replace('.', ',')}%
            </strong>{' '}
            rok do roku, {okres.tytul.toLowerCase()}
          </span>
        </p>
      </Link>
      <section aria-labelledby="w-uzyciu" className={`${KAFEL} p-6 md:p-8`}>
        <h2 id="w-uzyciu" className="text-lg font-semibold text-slate-950 dark:text-white">Najwięcej aut w użyciu</h2>
        <ul className="mt-4 space-y-3">
          {flota.map((f) => (
            <li key={f.adres}>
              <Link href={f.adres} className={`block hover:underline ${FOKUS}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-medium text-slate-950 dark:text-white">{f.nazwa}</span>
                  <span className="font-naglowek font-semibold tabular-nums text-slate-950 dark:text-white">{liczba(f.liczba)}</span>
                </span>
                <span aria-hidden="true" className="mt-1 block h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                  <span className="block h-2 rounded-full bg-steel-700 dark:bg-steel-300" style={{ width: `${(f.liczba / maxFlota) * 100}%` }} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/rankingi/" className={`mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-steel-700 hover:underline dark:text-steel-300 ${FOKUS}`}>
          Wszystkie rankingi (CEPiK) <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
      <div className="flex flex-col justify-between rounded-[28px] bg-steel-50 ring-1 ring-steel-200 text-slate-950 p-6 md:p-8">
        <div>
          <LogoKanalu className="text-2xl text-steel-700" />
          <p className="mt-3 text-lg leading-snug text-slate-700">Nasz kanał na YouTube. Ciekawostki i historie o samochodach.</p>
        </div>
        <a href={`${site.youtubeChannelUrl}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className={`mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-rust-500 px-5 py-3 font-semibold text-slate-950 hover:bg-rust-400 ${FOKUS}`}>
          <Play aria-hidden="true" className="h-4 w-4 fill-current" /> Subskrybuj kanał
        </a>
      </div>
    </div>
  );
}

/** Logo kanału MotoFormat: „MOTO” cienkie + „FORMAT” grube (wg brandingu kanału) */
export function LogoKanalu({ className = '', pionowe = false }: { className?: string; pionowe?: boolean }) {
  return (
    <span translate="no" className={`uppercase leading-none ${pionowe ? 'inline-flex flex-col' : 'inline-flex'} ${className}`}>
      <span className="font-light tracking-[0.06em]">Moto</span>
      <span className="font-bold tracking-[0.02em]">Format</span>
    </span>
  );
}

/** Aktualności: duży kafel + cztery mniejsze */
export function TablicaAktualnosci() {
  const glowna = wiadomosci().find((a) => a.zdjecie);
  const lista = wiadomosci().filter((a) => a.slug !== glowna?.slug).slice(0, 5);
  if (!lista.length) return null;
  const [pierwsza, ...reszta] = lista;
  const zdjecie = (a: (typeof lista)[number], i: number) => {
    const z = ZDJECIA[zastepcze[i % zastepcze.length]];
    return { src: a.zdjecie?.male || z.srcMaly || z.src };
  };
  return (
    <section aria-labelledby="aktualnosci-glowna" className="space-y-6">
      <NaglowekSekcji id="aktualnosci-glowna" tytul="Aktualności" link="Wszystkie" adres="/aktualnosci/" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href={`/aktualnosci/${pierwsza.slug}/`} className={`group flex flex-col overflow-hidden ${KAFEL} md:col-span-2 lg:row-span-2 ${FOKUS}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zdjecie(pierwsza, 0).src} alt="" width={800} height={450} loading="lazy" className="aspect-video w-full object-cover" />
          <div className="p-6 md:p-8">
            <p className={`text-sm ${MUTED}`}>
              {TYPY[pierwsza.typ].krotko}, {formatDate(pierwsza.data)}
            </p>
            <h3 className="mt-2 font-naglowek text-3xl font-bold leading-tight text-slate-950 group-hover:underline dark:text-white md:text-4xl">{bezLamania(pierwsza.tytul)}</h3>
            {pierwsza.lead && <p className="mt-3 line-clamp-3 text-lg leading-relaxed text-slate-700 dark:text-slate-300">{bezLamania(pierwsza.lead)}</p>}
          </div>
        </Link>
        {reszta.map((a, i) => (
          <Link key={a.slug} href={`/aktualnosci/${a.slug}/`} className={`group flex flex-col p-5 ${KAFEL_MALY} ${FOKUS}`}>
            <p className={`text-sm ${MUTED}`}>
              {TYPY[a.typ].krotko}, {formatDate(a.data)}
            </p>
            <h3 className="mt-2 line-clamp-3 font-naglowek text-xl font-semibold leading-tight text-slate-950 group-hover:underline dark:text-white">{bezLamania(a.tytul)}</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zdjecie(a, i + 1).src} alt="" width={800} height={450} loading="lazy" className="mt-auto aspect-[2/1] w-full rounded-xl object-cover pt-4" />
          </Link>
        ))}
      </div>
    </section>
  );
}

type Pozycja = ReturnType<typeof menuGlowne>[number]['pozycje'][number];

/** Narzędzia: kafle z ikonami (8 na start, reszta po kliknięciu) */
export function TablicaNarzedzia({ narzedzia }: { narzedzia: Pozycja[] }) {
  const kafel = (p: Pozycja) => (
    <li key={p.adres}>
      <Link href={p.adres} className={`flex h-full flex-col p-5 hover:bg-slate-50 dark:hover:bg-slate-800 ${KAFEL_MALY} ${FOKUS}`}>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-steel-100 text-steel-700 dark:bg-slate-800 dark:text-steel-300">
          <IkonaMenu ikona={p.ikona} />
        </span>
        <span className="mt-4 font-naglowek text-xl font-semibold leading-tight text-slate-950 dark:text-white">{p.nazwa}</span>
        <span className={`mt-1 ${MUTED}`}>{p.opis}</span>
      </Link>
    </li>
  );
  return (
    <section aria-labelledby="narzedzia-glowna" className="space-y-6">
      <NaglowekSekcji id="narzedzia-glowna" tytul="Narzędzia dla kierowcy" link="Kalkulatory" adres="/kalkulatory/" />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{narzedzia.slice(0, 8).map(kafel)}</ul>
      {narzedzia.length > 8 && (
        <details className="group">
          <summary className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-white px-4 font-medium text-slate-950 hover:bg-rust-100 dark:bg-slate-900 dark:text-white [&::-webkit-details-marker]:hidden ${FOKUS}`}>
            Pokaż wszystkie narzędzia ({narzedzia.length}) <ArrowRight className="h-4 w-4 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{narzedzia.slice(8).map(kafel)}</ul>
        </details>
      )}
    </section>
  );
}

/** Przypomnienie o OC – mały kafel akcji */
export function KafelPrzypomnien() {
  return (
    <Link href="/przypomnienia/" className={`flex items-center gap-4 rounded-[28px] bg-steel-50 ring-1 ring-steel-200 text-slate-950 p-6 hover:bg-steel-100 ${FOKUS}`}>
      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-rust-500 text-slate-950">
        <BellRing className="h-6 w-6" aria-hidden="true" />
      </span>
      <span>
        <b className="block text-lg leading-snug">Przypomnimy Ci o OC i przeglądzie</b>
        <span className="text-slate-700">E-mail przed końcem polisy i terminu badania</span>
      </span>
    </Link>
  );
}

/** Sekcja kanału MotoFormat na dole strony */
export function TablicaKanal() {
  return (
    <section aria-labelledby="kanal-glowna" className="grid gap-8 rounded-[28px] bg-steel-50 ring-1 ring-steel-200 text-slate-950 p-8 md:grid-cols-[1.2fr_1fr] md:items-end md:p-12">
      <div>
        <LogoKanalu pionowe className="text-6xl text-steel-700 md:text-8xl" />
        <h2 id="kanal-glowna" className="mt-8 font-naglowek text-3xl font-semibold md:text-4xl">
          Kanał {site.youtubeChannelName}: ciekawostki i historie o samochodach
        </h2>
      </div>
      <div>
        <p className="text-lg leading-relaxed text-slate-700">Auta, które zmieniły rynek, liczby z polskich rejestracji i premiery opowiedziane po ludzku.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`${site.youtubeChannelUrl}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className={`rounded-full bg-rust-500 px-6 py-3.5 font-semibold text-slate-950 hover:bg-rust-400 ${FOKUS}`}>
            Subskrybuj na YouTube
          </a>
          <Link href="/filmy/" className={`rounded-full border border-steel-300 bg-white px-6 py-3.5 font-semibold hover:border-steel-700 ${FOKUS}`}>
            Artykuły z filmów
          </Link>
        </div>
      </div>
    </section>
  );
}
