import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import {
  opublikowaneAktualnosci,
  bezLamania,
  TYPY,
  type Aktualnosc,
  type TypAktualnosci,
} from "@/lib/aktualnosci";
import { ChipTypu } from "@/components/aktualnosci/ListaAktualnosci";
import { ZDJECIA, type KluczZdjecia } from "@/config/zdjecia";
import { formatDate } from "@/lib/format";

// Strona główna, zaraz pod nagłówkiem: dział „Newsy motoryzacyjne”.
// Pokazuje tylko wiadomości (z rynku, akcje serwisowe, komunikaty, premiery) – bez poradników zakupowych „jakie auto do X zł”,
// które mają własny blok niżej. Pierwszy (najnowszy) wpis jest duży, kolejne 4 obok w formie listy, a następne 4 w rzędzie kafelków pod spodem.
// Gdy wpis nie ma własnego zdjęcia, dostaje zdjęcie zastępcze pasujące do działu.
// Bez opublikowanych wiadomości dział się nie pokazuje.

const DZIALY_NEWSOW: TypAktualnosci[] = [
  "wiadomosci",
  "akcje-serwisowe",
  "komunikaty",
  "premiery",
];

// Zdjęcia zastępcze (ogólne ujęcia dróg i aut, bez marek) – kolejne wpisy dostają kolejne zdjęcia, żeby kafle się nie powtarzały
const ZDJECIA_ZASTEPCZE: KluczZdjecia[] = ['atlas', 'trasa', 'glowne', 'mandaty', 'filmy'];

function zdjecieWpisu(a: Aktualnosc, nr: number, duze = false) {
  if (a.zdjecie)
    return { src: duze ? a.zdjecie.duze : a.zdjecie.male, alt: a.zdjecie.alt };
  const z = ZDJECIA[ZDJECIA_ZASTEPCZE[nr % ZDJECIA_ZASTEPCZE.length]];
  // zdjęcie zastępcze jest tylko ozdobą – nie opisuje treści wpisu, więc pusty alt
  return { src: duze ? z.src : (z.srcMaly ?? z.src), alt: "" };
}

export default function SekcjaNewsowGlowna() {
  const lista = opublikowaneAktualnosci()
    .filter((a) => DZIALY_NEWSOW.includes(a.typ))
    .slice(0, 9);
  if (!lista.length) return null;
  // Mało wpisów (do 3) – równe kafle ze zdjęciami obok siebie. Więcej – duży kafel + lista z miniaturami.
  const malo = lista.length < 4;
  const [glowny, ...pozostale] = lista;
  // jak na portalach: duży news + 4 obok, a pod spodem rząd kolejnych (do 4)
  const reszta = pozostale.slice(0, 4);
  const dalsze = pozostale.slice(4);

  return (
    <section aria-labelledby="newsy-glowna" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="newsy-glowna"
            className="flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white"
          >
            <Newspaper className="w-7 h-7 text-rust-600" aria-hidden="true" />{" "}
            Newsy motoryzacyjne
          </h2>
          <p className="text-sm text-slate-500">
            Akcje serwisowe, komunikaty dla kierowców, premiery
            i&nbsp;wiadomości z&nbsp;rynku.
          </p>
        </div>
        <Link
          href="/aktualnosci/"
          className="inline-flex items-center gap-1 text-sm font-bold text-sky-700 dark:text-sky-300 hover:underline"
        >
          Wszystkie newsy <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {malo ? (
        <ul
          className={`grid grid-cols-1 gap-4 ${lista.length === 2 ? "md:grid-cols-2" : lista.length === 3 ? "md:grid-cols-3" : ""}`}
        >
          {lista.map((a, i) => (
            <li key={a.slug} className="flex">
              <KafelZeZdjeciem a={a} nr={i} duzy={lista.length === 1} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
          <KafelZeZdjeciem a={glowny} nr={0} duzy />

          {/* kolejne wpisy – lista z miniaturami */}
          {
            <ul className="flex flex-col divide-y divide-slate-200 dark:divide-slate-800 rounded-3xl bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 shadow-[0_12px_32px_-22px_rgba(15,23,42,0.35)]">
              {reszta.map((a, i) => {
                const z = zdjecieWpisu(a, i + 1);
                return (
                  <li key={a.slug} className="flex-1">
                    <Link
                      href={`/aktualnosci/${a.slug}/`}
                      className="group h-full flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 first:rounded-t-3xl last:rounded-b-3xl"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={z.src}
                        alt={z.alt}
                        loading="lazy"
                        decoding="async"
                        width={112}
                        height={80}
                        className="w-24 h-20 sm:w-28 shrink-0 rounded-2xl object-cover"
                      />
                      <span className="min-w-0 space-y-1.5">
                        <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <ChipTypu typ={a.typ} />
                          <time dateTime={a.data}>{formatDate(a.data)}</time>
                        </span>
                        <span className="block font-bold leading-snug text-slate-900 dark:text-white group-hover:underline line-clamp-2">
                          {bezLamania(a.tytul)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          }
        </div>
      )}

      {/* kolejne newsy – rząd kafelków ze zdjęciem u góry */}
      {!malo && dalsze.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dalsze.map((a, i) => {
            const z = zdjecieWpisu(a, i + 5);
            return (
              <li key={a.slug} className="flex">
                <Link
                  href={`/aktualnosci/${a.slug}/`}
                  className="group flex w-full flex-row sm:flex-col items-center sm:items-stretch overflow-hidden rounded-3xl bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 hover:ring-slate-400 dark:hover:ring-slate-600 shadow-[0_12px_32px_-22px_rgba(15,23,42,0.35)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={z.src} alt={z.alt} loading="lazy" decoding="async" width={400} height={225} className="w-28 h-24 sm:w-full sm:h-auto shrink-0 sm:aspect-[16/9] object-cover" />
                  <span className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                    <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <ChipTypu typ={a.typ} />
                      <time dateTime={a.data}>{formatDate(a.data)}</time>
                    </span>
                    <span className="font-bold leading-snug text-slate-900 dark:text-white group-hover:underline line-clamp-3">{bezLamania(a.tytul)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* szybkie przejście do działów */}
      <nav aria-label="Działy newsów" className="flex flex-wrap gap-2">
        {DZIALY_NEWSOW.map((t) => (
          <Link
            key={t}
            href={`/aktualnosci/${t}/`}
            className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-800 hover:ring-slate-400"
          >
            {TYPY[t].nazwa}
          </Link>
        ))}
      </nav>
    </section>
  );
}

// Kafel ze zdjęciem w tle i tytułem na dole (duży – dla najnowszego wpisu)
function KafelZeZdjeciem({
  a,
  nr,
  duzy = false,
}: {
  a: Aktualnosc;
  /** kolejny numer kafla – decyduje o zdjęciu zastępczym */
  nr: number;
  duzy?: boolean;
}) {
  const z = zdjecieWpisu(a, nr, duzy);
  return (
    <Link
      href={`/aktualnosci/${a.slug}/`}
      className={`group relative flex w-full overflow-hidden rounded-3xl bg-slate-900 text-white ring-1 ring-slate-200 dark:ring-slate-800 shadow-[0_12px_32px_-22px_rgba(15,23,42,0.35)] ${duzy ? "min-h-[20rem] sm:min-h-[24rem]" : "min-h-[18rem]"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={z.src}
        alt={z.alt}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"
        aria-hidden="true"
      />
      <div className={`relative mt-auto space-y-3 ${duzy ? "p-6" : "p-5"}`}>
        <span className="flex flex-wrap items-center gap-2 text-xs text-white/80">
          <ChipTypu typ={a.typ} />
          <time dateTime={a.data}>{formatDate(a.data)}</time>
        </span>
        <span
          className={`block font-extrabold tracking-tight leading-tight ${duzy ? "text-2xl sm:text-3xl" : "text-xl"}`}
        >
          {bezLamania(a.tytul)}
        </span>
        <span
          className={`block text-white/85 leading-relaxed max-w-2xl ${duzy ? "text-sm sm:text-base line-clamp-3" : "text-sm line-clamp-2"}`}
        >
          {a.lead}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-bold">
          Czytaj{" "}
          <ArrowRight
            className="w-4 h-4 group-hover:translate-x-1 transition-transform"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
