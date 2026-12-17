import Link from 'next/link';
import { ArrowRight, BellRing, ClipboardCheck, FileText, ScanLine, TriangleAlert, Gauge } from 'lucide-react';
import NewsyNaStarcie from '@/components/glowna/NewsyNaStarcie';
import NewsyZFiltrem from '@/components/glowna/NewsyZFiltrem';
import { SzybkaTrasa, SzybkiMandat } from '@/components/glowna/SzybkieKalkulatory';
import VinWidget from '@/components/VinWidget';
import ZdjecieTla from '@/components/ZdjecieTla';
import { ZDJECIA, type KluczZdjecia } from '@/config/zdjecia';
import { opublikowaneAktualnosci, bezLamania, TYPY, TYPY_NEWSOW, type Aktualnosc } from '@/lib/aktualnosci';
import { najpopularniejsze } from '@/lib/infografiki';
import { poradnik } from '@/lib/poradniki';
import { formatDate } from '@/lib/format';
import { cenyPaliw, linkVin, linkVinOgolny, panelDane, pokazModul } from '@/lib/panel';

// Sekcje górnej części strony głównej (układ „Portal” z grudnia 2026):
// wiadomości ze zdjęciem → szybkie narzędzia (trasa, mandat, VIN) → kafelki „Co chcesz dziś zrobić?” → najnowsze + ranking → poradniki.

const CIEN = 'shadow-[0_14px_34px_-24px_rgba(15,36,56,0.55)]';
const KARTA = `rounded-3xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 ${CIEN}`;
const PODNIES = 'transition hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0';

export function Naglowek({ id, tytul, link, adres }: { id: string; tytul: string; link?: string; adres?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {tytul}
      </h2>
      {link && adres && (
        <Link href={adres} className="inline-flex min-h-11 items-center gap-2 font-bold text-steel-700 hover:underline dark:text-steel-300">
          {link} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

const wiadomosci = () => opublikowaneAktualnosci().filter((a) => TYPY_NEWSOW.includes(a.typ));
/** Cztery najnowsze wiadomości z własnym zdjęciem – trafiają na samą górę */
const naStart = () => wiadomosci().filter((a) => a.zdjecie).slice(0, 4);

export function GoraGlownej() {
  const lista = naStart();
  if (!lista.length) return null;
  return (
    <NewsyNaStarcie
      lista={lista.map((a) => ({
        slug: a.slug,
        dzial: TYPY[a.typ].krotko,
        tytul: bezLamania(a.tytul),
        lead: bezLamania(a.lead),
        duze: a.zdjecie!.duze,
        male: a.zdjecie!.male,
        alt: a.zdjecie!.alt
      }))}
    />
  );
}

export function SzybkieNarzedzia() {
  const c = cenyPaliw();
  const v = panelDane.moduly?.vin;
  const k = { slug: 'narzedzie-glowna-szybki', marka: '', model: '' };
  const cv = v?.partner === 'carvertical';
  const vin = pokazModul('vin', k);
  return (
    <section aria-labelledby="szybkie-narzedzia" className="space-y-5">
      <Naglowek id="szybkie-narzedzia" tytul="Policz i sprawdź od razu" link="Wszystkie kalkulatory" adres="/kalkulatory/" />
      <div className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${vin ? 'lg:grid-cols-3' : ''}`}>
        <SzybkaTrasa ceny={{ pb95: c.pb95, on: c.on, lpg: c.lpg }} stan={new Date(c.data + 'T12:00:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })} />
        <SzybkiMandat />
        {vin && (
          <section aria-labelledby="szybki-vin" className={`relative flex min-w-0 overflow-hidden rounded-3xl bg-steel-900 text-white md:col-span-2 lg:col-span-1 ${CIEN}`}>
            <ZdjecieTla klucz="kupujesz" className="opacity-50" />
            <div className="absolute inset-0 bg-gradient-to-b from-steel-900/60 to-steel-900 to-75%" aria-hidden="true" />
            <div className="relative flex w-full flex-col gap-4 p-6">
              <h3 id="szybki-vin" className="flex items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white text-steel-700">
                  <ScanLine className="h-6 w-6" aria-hidden="true" />
                </span>
                Kupujesz używane?
              </h3>
              <p className="text-lg leading-snug">
                {cv ? 'Raport carVertical pokaże przebieg, szkody i zdjęcia auta z przeszłości.' : 'Wpisz VIN i sprawdź przebieg, szkody i historię auta.'}
              </p>
              <VinWidget
                szablon={linkVin(k)}
                ogolny={linkVinOgolny(k)}
                partner={v?.partner || 'vin'}
                karta={k.slug}
                przycisk={cv ? 'Sprawdź w carVertical' : 'Sprawdź auto'}
                kod={v?.kod || ''}
                rabat={v?.rabat || ''}
              />
              <span className="text-sm text-steel-200">Link partnerski{cv ? ' carVertical' : ''}</span>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}

const KAFLE: { zdjecie: KluczZdjecia; tytul: string; opis: string; gradient: string; szerokosc: string; pozycja?: string; linki: { nazwa: string; adres: string }[] }[] = [
  {
    zdjecie: 'kupujesz',
    tytul: 'Kupuję auto',
    opis: 'Typowe usterki modelu, oględziny i formalności.',
    gradient: 'from-rust-900 via-rust-900/80',
    szerokosc: 'lg:col-span-3',
    linki: [
      { nazwa: 'Asystent zakupu', adres: '/asystent-zakupu/' },
      { nazwa: 'Sprawdź VIN', adres: '/sprawdz-vin/' },
      { nazwa: 'Kody błędów', adres: '/kody-bledow/' }
    ]
  },
  {
    zdjecie: 'trasa',
    tytul: 'Ruszam w trasę',
    opis: 'Koszt przejazdu, mandaty i mapa fotoradarów.',
    gradient: 'from-steel-900 via-steel-900/60',
    szerokosc: 'lg:col-span-2',
    pozycja: 'object-[50%_85%]',
    linki: [
      { nazwa: 'Koszt trasy', adres: '/koszt-trasy/' },
      { nazwa: 'Fotoradary', adres: '/fotoradary/' }
    ]
  },
  {
    zdjecie: 'elektryki',
    tytul: 'Jeżdżę elektrykiem',
    opis: 'Ładowarki na mapie: złącza, moc i droga.',
    gradient: 'from-emerald-950 via-emerald-950/70',
    szerokosc: 'lg:col-span-2',
    linki: [
      { nazwa: 'Mapa ładowarek', adres: '/ladowarki/' },
      { nazwa: 'Koszt ładowania', adres: '/koszt-ladowania-elektryka/' }
    ]
  },
  {
    zdjecie: 'opony',
    tytul: 'Dbam o auto',
    opis: 'Opony, polisa i przypomnienia o terminach.',
    gradient: 'from-slate-900 via-slate-900/70',
    szerokosc: 'lg:col-span-3',
    linki: [
      { nazwa: 'Dobór opon', adres: '/dobor-opon/' },
      { nazwa: 'Porównaj OC i AC', adres: '/ubezpieczenie-oc/' },
      { nazwa: 'Przypomnienia', adres: '/przypomnienia/' }
    ]
  }
];

export function KafleGlownej() {
  return (
    <section aria-labelledby="co-zrobic" className="space-y-5">
      <Naglowek id="co-zrobic" tytul="Co chcesz dziś zrobić?" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {KAFLE.map((k) => (
          <div key={k.tytul} className={`relative flex min-h-[19rem] overflow-hidden rounded-3xl bg-slate-800 text-white ${PODNIES} ${k.szerokosc}`}>
            <ZdjecieTla klucz={k.zdjecie} className={k.pozycja} />
            <div className={`absolute inset-0 bg-gradient-to-t ${k.gradient} via-45% to-transparent`} aria-hidden="true" />
            <div className="relative mt-auto w-full space-y-2 p-6">
              <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{k.tytul}</h3>
              <p>{k.opis}</p>
              <ul className="flex flex-wrap gap-2 pt-2">
                {k.linki.map((l) => (
                  <li key={l.adres}>
                    <Link href={l.adres} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 font-bold text-steel-900 hover:bg-steel-100">
                      {l.nazwa}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Zdjęcia zastępcze dla wpisów bez własnego zdjęcia (ogólne ujęcia, bez marek) – na zmianę, żeby się nie powtarzały obok siebie
const ZASTEPCZE: KluczZdjecia[] = ['atlas', 'trasa', 'glowne', 'mandaty', 'filmy'];

export function NajnowszeGlownej() {
  const uzyte = new Set(naStart().map((a) => a.slug));
  const wszystkie = wiadomosci().filter((a) => !uzyte.has(a.slug));
  if (!wszystkie.length) return null;
  // do przeglądarki wysyłamy tylko tyle, ile trzeba: 6 najnowszych ogółem i po 6 z każdego działu
  const potrzebne = new Set<Aktualnosc>([...wszystkie.slice(0, 6), ...TYPY_NEWSOW.flatMap((t) => wszystkie.filter((a) => a.typ === t).slice(0, 6))]);
  const lista = wszystkie.filter((a) => potrzebne.has(a));
  const dzialy = TYPY_NEWSOW.filter((t) => lista.some((a) => a.typ === t)).map((t) => ({ typ: t, nazwa: TYPY[t].krotko }));
  const top = najpopularniejsze(5);
  const max = top[0]?.liczba || 1;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
      <section aria-labelledby="najnowsze" className="min-w-0 space-y-4">
        <Naglowek id="najnowsze" tytul="Najnowsze" link="Wszystkie aktualności" adres="/aktualnosci/" />
        <NewsyZFiltrem
          dzialy={dzialy}
          lista={lista.map((a, i) => {
            const z = ZDJECIA[ZASTEPCZE[i % ZASTEPCZE.length]];
            return {
              slug: a.slug,
              typ: a.typ,
              dzial: TYPY[a.typ].krotko,
              tytul: bezLamania(a.tytul),
              data: formatDate(a.data),
              zdjecie: a.zdjecie?.male || z.srcMaly || z.src,
              alt: a.zdjecie?.alt || ''
            };
          })}
        />
      </section>
      <aside aria-label="Ranking i przypomnienia" className="space-y-5">
        <section aria-labelledby="ranking-glowna" className={`${KARTA} p-6`}>
          <h2 id="ranking-glowna" className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ranking aut
          </h2>
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Auta w użyciu w Polsce według CEPiK</p>
          <ol className="space-y-1">
            {top.map((m, i) => (
              <li key={m.adres}>
                <Link href={m.adres} className="group block py-2 text-slate-900 dark:text-white">
                  <span className="flex justify-between gap-3">
                    <b className="group-hover:underline">
                      {i + 1}. {m.nazwa}
                    </b>
                    <span className="whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-400">{m.liczba.toLocaleString('pl-PL')}</span>
                  </span>
                  <span className="mt-1.5 block h-2 rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden="true">
                    <span className={`block h-2 rounded-full ${i === 0 ? 'bg-rust-600' : 'bg-steel-700 dark:bg-steel-400'}`} style={{ width: `${(m.liczba / max) * 100}%` }} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <Link href="/rankingi/" className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-steel-700 hover:underline dark:text-steel-300">
            Wszystkie rankingi <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
        <Link href="/przypomnienia/" className={`flex items-center gap-4 rounded-3xl bg-steel-700 p-6 text-white ${PODNIES}`}>
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-rust-400 text-steel-900">
            <BellRing className="h-6 w-6" aria-hidden="true" />
          </span>
          <span>
            <b className="block text-lg leading-snug">Przypomnimy Ci o OC</b>
            <span className="text-steel-100">E-mail przed końcem polisy i przeglądu</span>
          </span>
        </Link>
      </aside>
    </div>
  );
}

const PRZYDATNE = [
  { slug: 'umowa-kupna-sprzedazy-samochodu', tytul: 'Umowa kupna-sprzedaży', opis: 'Wzór do wydruku', ikona: FileText, kolor: 'bg-steel-100 text-steel-700' },
  { slug: 'kolizja-bez-policji', tytul: 'Kolizja bez policji', opis: 'Oświadczenie sprawcy', ikona: TriangleAlert, kolor: 'bg-rust-100 text-rust-700' },
  { slug: 'przeglad-techniczny-terminy-koszt', tytul: 'Przegląd techniczny', opis: 'Terminy i koszt', ikona: ClipboardCheck, kolor: 'bg-emerald-100 text-emerald-800' },
  { slug: 'cofniety-licznik-jak-sprawdzic-przebieg', tytul: 'Cofnięty licznik', opis: 'Jak sprawdzić przebieg', ikona: Gauge, kolor: 'bg-amber-100 text-amber-900' }
];

export function PrzydatnePoradniki() {
  const lista = PRZYDATNE.filter((p) => poradnik(p.slug));
  return (
    <section aria-labelledby="przydatne" className="space-y-5">
      <Naglowek id="przydatne" tytul="Poradniki, które się przydają" link="Wszystkie poradniki" adres="/poradniki/" />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lista.map((p) => (
          <li key={p.slug}>
            <Link href={`/poradniki/${p.slug}/`} className={`flex h-full items-center gap-4 p-5 ${KARTA} ${PODNIES}`}>
              <span className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl ${p.kolor}`}>
                <p.ikona className="h-7 w-7" aria-hidden="true" />
              </span>
              <span>
                <b className="block text-lg leading-snug text-slate-900 dark:text-white">{p.tytul}</b>
                <span className="text-slate-600 dark:text-slate-400">{p.opis}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
