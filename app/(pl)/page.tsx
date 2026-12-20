import type { Metadata } from 'next';
import { hreflang } from '@/lib/tlumaczenia';
import { getModelSummaries } from '@/lib/models';
import ModelFilters from '@/components/ModelFilters';
import YouTubeIcon from '@/components/YouTubeIcon';
import ZdjecieTla from '@/components/ZdjecieTla';
import IkonaMenu from '@/components/IkonaMenu';
import { ArrowRight } from 'lucide-react';
import { udzialSprowadzonych } from '@/lib/infografiki';
import { menuGlowne } from '@/lib/menu';
import Link from 'next/link';
import { site } from '@/config/site';
import KodStrony from '@/components/KodStrony';
import ZapisNewslettera from '@/components/ZapisNewslettera';
import { newsletterWlaczony } from '@/lib/newsletter';
import ReklamaStrony from '@/components/ReklamaStrony';
import { pokazModul } from '@/lib/panel';
import SekcjaVinGlowna from '@/components/SekcjaVinGlowna';
import { GoraGlownej, SzybkieNarzedzia, KafleGlownej, NajnowszeGlownej, PrzydatnePoradniki } from '@/components/glowna/SekcjeGlowne';
import { PORADNIKI } from '@/lib/poradniki';
import SekcjaNiezbednikaGlowna from '@/components/sklep/SekcjaNiezbednikaGlowna';

const K_GLOWNA = { slug: 'strona-glowna', marka: '', model: '' };

// Tytuł i opis strony głównej dla Google (ustawione tylko tutaj – podstrony mają własne).
// „absolute” = bez dopisku „ | MotoRaport”, bo nazwa jest już w tytule.
// Tytuł mówi, co człowiek tu załatwi – tak jak ludzie szukają w Google (57 znaków, nie zostanie ucięty)
const TYTUL_GLOWNEJ = 'Sprawdź auto przed zakupem: VIN, usterki, OC | MotoRaport';
// Opis ok. 150 znaków – mieści się w limicie ok. 155–160, więc Google nie utnie końcówki
const OPIS_GLOWNEJ =
  'Kupujesz używane auto? Sprawdź VIN, typowe usterki i silniki modelu, porównaj OC i policz koszty. Darmowe narzędzia, poradniki i newsy motoryzacyjne.';

// Strona główna ma wersje /uk/ i /en/ – informujemy o nich Google (hreflang)
export const metadata: Metadata = {
  title: { absolute: TYTUL_GLOWNEJ },
  description: OPIS_GLOWNEJ,
  alternates: { canonical: '/', languages: hreflang('/') },
  // Ten sam tytuł i opis przy udostępnianiu linku (Facebook, Messenger itp.)
  openGraph: {
    siteName: site.name,
    title: TYTUL_GLOWNEJ,
    description: OPIS_GLOWNEJ,
    url: '/',
    locale: 'pl_PL',
    type: 'website'
  }
};

export default function HomePage() {
  const models = getModelSummaries();
  const vin = pokazModul('vin', K_GLOWNA);
  const newsletter = process.env.NEXT_PUBLIC_STATYCZNA !== '1' && newsletterWlaczony();
  const sprowadzone = Math.round(udzialSprowadzonych() * 100);

  const grupy = menuGlowne();
  const narzedzia = grupy.flatMap((g) => g.pozycje).filter((p) => !['/marki/', '/rankingi/', '/wojewodztwa/', '/metodologia/'].includes(p.adres) && !p.adres.startsWith('/poradniki/'));

  return (
    <div className="space-y-16 pb-20 -mb-20 bg-steel-50 dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-14">
        <div className="space-y-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
            Poradniki, raporty i&nbsp;wiedza o&nbsp;autach <span className="text-rust-600 dark:text-rust-400">w&nbsp;jednym miejscu</span>
          </h1>
          {/* Najważniejsze wiadomości: duże zdjęcie i cztery miniatury */}
          <GoraGlownej />
        </div>
        {/* Koszt trasy, mandat i VIN w carVertical */}
        <SzybkieNarzedzia />
        <ReklamaStrony miejsce="slotGlowna" strona="strona-glowna" />
        <KafleGlownej />
        <NajnowszeGlownej />
        {/* Newsletter – widoczny, gdy wysyłka e-maili jest skonfigurowana */}
        {newsletter && <ZapisNewslettera zrodlo="strona-glowna" />}
      </div>

      {/* Raport VIN (carVertical) – widoczny, gdy w panelu jest link partnerski */}
      {vin && <SekcjaVinGlowna sprowadzone={sprowadzone} />}

      <div className="max-w-6xl mx-auto px-4 space-y-16">
        <PrzydatnePoradniki />

        {/* Niezbędnik – widoczny dopiero, gdy sklep działa */}
        <SekcjaNiezbednikaGlowna />

        {/* Wszystkie narzędzia */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Narzędzia dla kierowcy</h2>
            <span className="text-xs text-slate-500">za darmo, bez rejestracji</span>
          </div>
          {/* Na start 8 najważniejszych narzędzi, reszta po kliknięciu (linki są w kodzie strony, więc Google je widzi) */}
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {narzedzia.slice(0, 8).map((p) => (
              <li key={p.adres}>
                <Link href={p.adres} className="flex items-start gap-3 h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-steel-400 hover:shadow-md rounded-2xl p-4 transition">
                  <span className="w-10 h-10 flex-shrink-0 rounded-xl bg-steel-50 dark:bg-slate-800 text-steel-600 dark:text-steel-300 flex items-center justify-center">
                    <IkonaMenu ikona={p.ikona} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-sm text-slate-900 dark:text-white">{p.nazwa}</span>
                    <span className="block text-xs text-slate-500">{p.opis}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {narzedzia.length > 8 && (
            <details className="group">
              <summary className="cursor-pointer list-none inline-flex items-center gap-1 text-sm font-semibold text-steel-700 dark:text-steel-300 hover:underline">
                Pokaż wszystkie narzędzia ({narzedzia.length}) <ArrowRight className="w-3.5 h-3.5 group-open:rotate-90 transition-transform" aria-hidden="true" />
              </summary>
              <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {narzedzia.slice(8).map((p) => (
              <li key={p.adres}>
                <Link href={p.adres} className="flex items-start gap-3 h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-steel-400 hover:shadow-md rounded-2xl p-4 transition">
                  <span className="w-10 h-10 flex-shrink-0 rounded-xl bg-steel-50 dark:bg-slate-800 text-steel-600 dark:text-steel-300 flex items-center justify-center">
                    <IkonaMenu ikona={p.ikona} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-sm text-slate-900 dark:text-white">{p.nazwa}</span>
                    <span className="block text-xs text-slate-500">{p.opis}</span>
                  </span>
                </Link>
              </li>
                ))}
              </ul>
            </details>
          )}
        </section>

      <section id="modele" className="scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Modele w atlasie</h2>
            <p className="text-sm text-slate-500">Kliknij model, aby zobaczyć mapę, statystyki i dane techniczne</p>
          </div>
          <Link href="/metodologia/" className="inline-flex items-center gap-1 text-xs font-semibold text-steel-600 dark:text-steel-400 hover:underline">
            Skąd są dane? <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
        <ModelFilters
          poczatkowe={[...models].sort((a, b) => b.cepik.liczbaWPolsce - a.cepik.liczbaWPolsce).slice(0, 24)}
          marki={[...new Set(models.map((m) => m.marka))].sort()}
          nadwozia={[...new Set(models.flatMap((m) => m.nadwozia))]}
          wszystkich={models.length}
        />
        {/* Zwykłe linki do kolejnych popularnych modeli – Google szybciej odwiedza karty, do których prowadzi link ze strony głównej */}
        <nav aria-label="Kolejne popularne modele" className="mt-8">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">Kolejne popularne modele</h3>
          <ul className="flex flex-wrap gap-2">
            {[...models]
              .sort((a, b) => b.cepik.liczbaWPolsce - a.cepik.liczbaWPolsce)
              .slice(24)
              .filter((m) => m.wszystkieGeneracje)
              .slice(0, 100)
              .map((m) => (
                <li key={m.slug}>
                  <Link
                    href={m.adres}
                    className="inline-block text-sm bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 hover:ring-rust-400 rounded-full px-3 py-1.5 text-slate-700 dark:text-slate-300"
                  >
                    {m.marka} {m.model}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </section>

      {/* Krótko: rankingi, województwa i polecane na sezon – zamiast trzech dużych sekcji */}
      <nav aria-label="Więcej zestawień" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-700 dark:text-slate-300 mr-1">Zobacz też:</span>
        {[
          { adres: '/rankingi/', nazwa: 'Rankingi aut' },
          { adres: '/wojewodztwa/', nazwa: 'Co jeździ w Twoim województwie' },
          { adres: '/polecane/', nazwa: 'Polecane na sezon' },
          { adres: '/opony/', nazwa: 'Dobór opon' },
          { adres: '/ubezpieczenie-oc/', nazwa: 'Porównaj OC' },
          { adres: '/poradniki/', nazwa: 'Wszystkie poradniki' },
          { adres: '/filmy/', nazwa: `Artykuły z kanału ${site.youtubeChannelName}` }
        ].map((l) => (
          <Link key={l.adres} href={l.adres} className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 hover:ring-steel-400 text-steel-700 dark:text-steel-300 font-semibold">
            {l.nazwa}
          </Link>
        ))}
      </nav>

      <section className="relative overflow-hidden rounded-3xl bg-slate-900 text-white">
        <ZdjecieTla klucz="filmy" className="opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-r from-red-950/90 via-slate-950/70 to-slate-900/30" aria-hidden="true" />
        <div className="relative p-8 sm:p-12 max-w-xl space-y-4">
          <YouTubeIcon className="w-12 h-12 text-red-500" />
          <h2 className="text-3xl font-extrabold">Zobacz to na filmach</h2>
          <p className="text-slate-200">Na kanale {site.youtubeChannelName} pokazuję auta z tego atlasu z bliska – zalety, usterki i to, na co patrzeć przy zakupie.</p>
          <a
            href={site.youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl shadow-sm transition-colors"
          >
            <YouTubeIcon className="w-5 h-5" />
            Przejdź na kanał {site.youtubeChannelName}
          </a>
        </div>
      </section>
        <KodStrony sciezka={'/'} />
      </div>
    </div>
  );
}
