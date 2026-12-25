import type { Metadata } from 'next';
import { hreflang } from '@/lib/tlumaczenia';
import { getModelSummaries } from '@/lib/models';
import ModelFilters from '@/components/ModelFilters';
import { ArrowRight } from 'lucide-react';
import { menuGlowne } from '@/lib/menu';
import Link from 'next/link';
import { site } from '@/config/site';
import KodStrony from '@/components/KodStrony';
import ZapisNewslettera from '@/components/ZapisNewslettera';
import { newsletterWlaczony } from '@/lib/newsletter';
import ReklamaStrony from '@/components/ReklamaStrony';
import { PrzydatnePoradniki } from '@/components/glowna/SekcjeGlowne';
import { SzybkaTrasa, SzybkiMandat } from '@/components/glowna/SzybkieKalkulatory';
import { TablicaGora, TablicaVin, TablicaLiczby, TablicaAktualnosci, TablicaNarzedzia, TablicaKanal, KafelPrzypomnien, NaglowekSekcji, KAFEL } from '@/components/glowna/TablicaGlowna';
import { cenyPaliw } from '@/lib/panel';
import SekcjaNiezbednikaGlowna from '@/components/sklep/SekcjaNiezbednikaGlowna';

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
  const newsletter = process.env.NEXT_PUBLIC_STATYCZNA !== '1' && newsletterWlaczony();
  const c = cenyPaliw();

  const grupy = menuGlowne();
  const narzedzia = grupy.flatMap((g) => g.pozycje).filter((p) => !['/marki/', '/rankingi/', '/wojewodztwa/', '/metodologia/'].includes(p.adres) && !p.adres.startsWith('/poradniki/'));
  const popularne = [...models].sort((a, b) => b.cepik.liczbaWPolsce - a.cepik.liczbaWPolsce);

  // Układ „Tablica” (25.12.2026): kafle na szarym tle strony (tło ustawia app/(pl)/layout.tsx)
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 pb-6 pt-4">
      <div className="space-y-4">
        <h1 className="px-1 font-naglowek text-2xl font-semibold text-slate-800 text-balance dark:text-slate-200 sm:text-3xl">
          Sprawdź auto przed zakupem: VIN, usterki, OC i&nbsp;newsy z&nbsp;rynku
        </h1>
        <TablicaGora />
        {/* carVertical – zawsze na stronie głównej (życzenie Marcina), gdy w panelu jest link partnerski */}
        <TablicaVin />
        <TablicaLiczby />
      </div>

      <ReklamaStrony miejsce="slotGlowna" strona="strona-glowna" />

      <TablicaAktualnosci />

      <section aria-labelledby="policz" className="space-y-6">
        <NaglowekSekcji id="policz" tytul="Policz od razu" link="Wszystkie kalkulatory" adres="/kalkulatory/" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SzybkaTrasa ceny={{ pb95: c.pb95, on: c.on, lpg: c.lpg }} stan={new Date(c.data + 'T12:00:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })} />
          <SzybkiMandat />
        </div>
      </section>

      <TablicaNarzedzia narzedzia={narzedzia} />

      <PrzydatnePoradniki />

      <KafelPrzypomnien />

      {/* Newsletter – widoczny, gdy wysyłka e-maili jest skonfigurowana */}
      {newsletter && <ZapisNewslettera zrodlo="strona-glowna" />}

      {/* Niezbędnik – widoczny dopiero, gdy sklep działa */}
      <SekcjaNiezbednikaGlowna />

      <section id="modele" aria-labelledby="modele-tytul" className={`scroll-mt-24 space-y-6 p-5 md:p-8 ${KAFEL}`}>
        <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
          <div>
            <h2 id="modele-tytul" className="font-naglowek text-4xl font-bold leading-none text-slate-950 dark:text-white md:text-5xl">Modele w atlasie</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">Kliknij model, aby zobaczyć usterki, silniki, mapę i statystyki</p>
          </div>
          <Link href="/metodologia/" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-steel-700 hover:underline dark:text-steel-300">
            Skąd są dane? <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ModelFilters
          poczatkowe={popularne.slice(0, 24)}
          marki={[...new Set(models.map((m) => m.marka))].sort()}
          nadwozia={[...new Set(models.flatMap((m) => m.nadwozia))]}
          wszystkich={models.length}
        />
        {/* Zwykłe linki do kolejnych popularnych modeli – Google szybciej odwiedza karty, do których prowadzi link ze strony głównej */}
        <nav aria-label="Kolejne popularne modele">
          <h3 className="mb-3 font-semibold text-slate-700 dark:text-slate-300">Kolejne popularne modele</h3>
          <ul className="flex flex-wrap gap-2">
            {popularne
              .slice(24)
              .filter((m) => m.wszystkieGeneracje)
              .slice(0, 100)
              .map((m) => (
                <li key={m.slug}>
                  <Link href={m.adres} className="inline-block rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-rust-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
                    {m.marka} {m.model}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </section>

      {/* Krótko: rankingi, województwa i polecane na sezon */}
      <nav aria-label="Więcej zestawień" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-semibold text-slate-700 dark:text-slate-300">Zobacz też:</span>
        {[
          { adres: '/rankingi/', nazwa: 'Rankingi aut' },
          { adres: '/wojewodztwa/', nazwa: 'Co jeździ w Twoim województwie' },
          { adres: '/polecane/', nazwa: 'Polecane na sezon' },
          { adres: '/opony/', nazwa: 'Dobór opon' },
          { adres: '/ubezpieczenie-oc/', nazwa: 'Porównaj OC' },
          { adres: '/poradniki/', nazwa: 'Wszystkie poradniki' },
          { adres: '/filmy/', nazwa: `Artykuły z kanału ${site.youtubeChannelName}` }
        ].map((l) => (
          <Link key={l.adres} href={l.adres} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 font-medium text-slate-900 hover:bg-rust-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
            {l.nazwa}
          </Link>
        ))}
      </nav>

      <TablicaKanal />
      <KodStrony sciezka={'/'} />
    </div>
  );
}
