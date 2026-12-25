'use client';
import { useId, useRef, useState } from 'react';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { sledz } from '@/lib/sledz';

// Duży panel „Sprawdź historię auta po numerze VIN” na stronie głównej (układ „Tablica”, grudzień 2026).
// Szablon linku i kod rabatowy przychodzą z panelu admina (moduł „vin”). Bez logo i kolorów partnera.
const WZOR_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;

export default function PanelVinGlowna({
  szablon,
  ogolny,
  partner,
  nazwaPartnera,
  kod,
  rabat,
  karta,
  punkty
}: {
  szablon: string;
  ogolny: string;
  partner: string;
  nazwaPartnera: string;
  kod: string;
  rabat: string;
  karta: string;
  punkty: string[];
}) {
  const id = useId();
  const pole = useRef<HTMLInputElement>(null);
  const [vin, setVin] = useState('');
  const [blad, setBlad] = useState('');
  const [skopiowano, setSkopiowano] = useState(false);
  const czysty = vin.toUpperCase().replace(/[^A-Z0-9]/g, '');

  const sprawdz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!WZOR_VIN.test(czysty)) {
      setBlad(
        czysty.length !== 17
          ? `VIN ma 17 znaków, wpisano ${czysty.length}. Przepisz go z dowodu rejestracyjnego (pole E).`
          : 'VIN nie zawiera liter I, O ani Q. Sprawdź, czy to nie cyfry 1 i 0.'
      );
      pole.current?.focus();
      return;
    }
    setBlad('');
    sledz('klik_partner', { modul: 'vin', partner, karta, zVinem: 1 });
    window.open(szablon.replaceAll('{vin}', encodeURIComponent(czysty)), '_blank', 'noopener');
  };

  const kopiuj = async () => {
    try {
      await navigator.clipboard.writeText(kod.toUpperCase());
      setSkopiowano(true);
      setTimeout(() => setSkopiowano(false), 2500);
    } catch {
      /* przeglądarka bez dostępu do schowka – kod i tak widać na przycisku */
    }
  };

  return (
    <section id="vin" aria-labelledby={`${id}-t`} className="scroll-mt-24">
      <div className="grid gap-8 rounded-[28px] bg-steel-50 p-6 text-slate-950 ring-1 ring-steel-200 md:p-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
        <div>
          <p className="w-fit rounded-full bg-rust-100 px-3 py-1 text-sm font-semibold text-rust-800">Zanim kupisz używane auto</p>
          <h2 id={`${id}-t`} className="mt-4 text-steel-700 font-naglowek text-4xl font-bold leading-[0.95] text-balance md:text-6xl">
            Sprawdź historię auta po numerze VIN
          </h2>
          <ul className="mt-6 space-y-2.5">
            {punkty.map((t) => (
              <li key={t} className="flex gap-3 text-lg text-slate-700">
                <ShieldCheck aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-rust-600" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[20px] bg-white p-5 text-slate-950 shadow-[0_14px_34px_-26px_rgba(15,36,56,0.5)] ring-1 ring-steel-100 dark:bg-slate-900 dark:text-white md:p-7">
          <form onSubmit={sprawdz} noValidate>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${id}-vin`} className="text-lg font-semibold">
                Numer VIN
              </label>
              <span aria-hidden="true" className={`tabular-nums text-sm ${czysty.length === 17 ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                {czysty.length}/17
              </span>
            </div>
            <input
              ref={pole}
              id={`${id}-vin`}
              name="vin"
              value={vin}
              maxLength={20}
              onChange={(e) => {
                setVin(e.target.value.toUpperCase());
                if (blad) setBlad('');
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="np. WVWZZZ1KZ6W000001…"
              aria-invalid={!!blad}
              aria-describedby={`${id}-blad ${id}-pom`}
              className={`mt-2 w-full rounded-xl border-2 bg-slate-100 px-4 py-4 font-naglowek text-2xl font-semibold uppercase tabular-nums tracking-[0.08em] placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:border-steel-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rust-300 dark:bg-slate-800 dark:focus:border-steel-300 ${blad ? 'border-red-700 dark:border-red-400' : 'border-transparent'}`}
            />
            <p id={`${id}-blad`} aria-live="polite" className="mt-2 min-h-[1.25rem] text-sm font-medium text-red-700 dark:text-red-400">
              {blad}
            </p>
            <p id={`${id}-pom`} className="text-sm text-slate-600 dark:text-slate-400">
              VIN znajdziesz w dowodzie rejestracyjnym (pole E), w ogłoszeniu albo pod przednią szybą.
            </p>
            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-rust-500 px-6 py-4 text-lg font-semibold text-slate-950 transition-colors hover:bg-steel-700 hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-steel-700 dark:focus-visible:outline-rust-300"
            >
              Sprawdź historię VIN
            </button>
          </form>

          {kod && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-400 p-3 dark:border-slate-600">
              <span className="text-[15px]">Kod rabatowy{rabat ? `, ${rabat.replace(/^-/, '')} taniej` : ''}:</span>
              <button
                type="button"
                onClick={kopiuj}
                aria-label={`Skopiuj kod ${kod.toUpperCase()}`}
                className="inline-flex items-center gap-2 rounded-lg bg-steel-700 px-3 py-1.5 font-semibold tracking-wide text-rust-300 hover:bg-steel-600 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-steel-700"
              >
                <span translate="no">{kod.toUpperCase()}</span>
                {skopiowano ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
              </button>
              <span aria-live="polite" className="text-sm text-slate-600 dark:text-slate-400">
                {skopiowano ? 'Skopiowano' : ''}
              </span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 dark:text-slate-400">
            <span>Link partnerski: {nazwaPartnera}</span>
            <a
              href={ogolny}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={() => sledz('klik_partner', { modul: 'vin', partner, karta, zVinem: 0 })}
              className="font-medium text-slate-950 underline underline-offset-4 hover:no-underline dark:text-white"
            >
              Nie masz VIN-u? Otwórz {nazwaPartnera}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
