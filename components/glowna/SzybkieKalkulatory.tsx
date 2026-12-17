'use client';
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Gauge, Route } from 'lucide-react';
import { przedzialDla } from '@/lib/mandaty';

// Dwa małe kalkulatory na stronie głównej: koszt trasy i wysokość mandatu.
// Ceny paliw przychodzą z panelu admina, stawki mandatów z lib/mandaty.ts – tych samych, których używają pełne narzędzia.

const zl = (x: number) => `${Math.round(x).toLocaleString('pl-PL')}\u00a0zł`;

function Suwak({ id, etykieta, opis, wartosc, min, max, krok, ustaw, ciemny = false }: { id: string; etykieta: string; opis: string; wartosc: number; min: number; max: number; krok: number; ustaw: (x: number) => void; ciemny?: boolean }) {
  return (
    <div>
      <div className="flex justify-between gap-3">
        <label htmlFor={id}>{etykieta}</label>
        <b className="tabular-nums">{opis}</b>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={krok}
        value={wartosc}
        aria-valuetext={opis}
        onChange={(e) => ustaw(Number(e.target.value))}
        className={`h-8 w-full cursor-pointer ${ciemny ? 'accent-rust-400' : 'accent-rust-600'}`}
      />
    </div>
  );
}

function Wynik({ etykieta, wynik, bok, ciemny = false }: { etykieta: string; wynik: string; bok: ReactNode; ciemny?: boolean }) {
  const szary = ciemny ? 'text-steel-200' : 'text-slate-600 dark:text-slate-400';
  return (
    <div className="mt-auto flex items-end justify-between gap-3" aria-live="polite">
      <div>
        <div className={szary}>{etykieta}</div>
        <div className="whitespace-nowrap text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">{wynik}</div>
      </div>
      <div className={`text-right ${szary}`}>{bok}</div>
    </div>
  );
}

const strzalka = <ArrowRight className="h-4 w-4" aria-hidden="true" />;

export function SzybkaTrasa({ ceny, stan }: { ceny: { pb95: number; on: number; lpg: number }; stan: string }) {
  const PALIWA = [
    ['pb95', 'Pb95'],
    ['on', 'Diesel'],
    ['lpg', 'LPG']
  ] as const;
  const [paliwo, setPaliwo] = useState<'pb95' | 'on' | 'lpg'>('pb95');
  const [km, setKm] = useState(300);
  const [spalanie, setSpalanie] = useState(7);
  const koszt = ((km * spalanie) / 100) * ceny[paliwo];
  return (
    <section aria-labelledby="szybka-trasa" className="flex min-w-0 flex-col gap-4 rounded-3xl bg-steel-700 p-6 text-white shadow-[0_14px_34px_-24px_rgba(15,36,56,0.55)]">
      <h3 id="szybka-trasa" className="flex items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-rust-400 text-steel-900">
          <Route className="h-6 w-6" aria-hidden="true" />
        </span>
        Ile kosztuje trasa?
      </h3>
      <div role="group" aria-label="Rodzaj paliwa" className="flex gap-1 rounded-2xl bg-steel-900 p-1">
        {PALIWA.map(([id, nazwa]) => (
          <button key={id} type="button" aria-pressed={paliwo === id} onClick={() => setPaliwo(id)} className={`min-h-11 flex-1 rounded-xl font-bold ${paliwo === id ? 'bg-white text-steel-900' : 'hover:bg-white/10'}`}>
            {nazwa}
          </button>
        ))}
      </div>
      <Suwak ciemny id="st-km" etykieta="Dystans" opis={`${km} km`} wartosc={km} min={20} max={1000} krok={10} ustaw={setKm} />
      <Suwak ciemny id="st-sp" etykieta="Spalanie" opis={`${String(spalanie).replace('.', ',')} l / 100 km`} wartosc={spalanie} min={3} max={16} krok={0.5} ustaw={setSpalanie} />
      <Wynik
        ciemny
        etykieta="Koszt paliwa"
        wynik={zl(koszt)}
        bok={
          <>
            w 4 osoby
            <b className="block whitespace-nowrap text-white">{zl(koszt / 4)} / os.</b>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-steel-100">
        <span>Ceny paliw z {stan}</span>
        <Link href="/koszt-trasy/" className="inline-flex min-h-11 items-center gap-1 font-bold text-white hover:underline">
          Dokładny kalkulator {strzalka}
        </Link>
      </div>
    </section>
  );
}

export function SzybkiMandat() {
  const [v, setV] = useState(23);
  const p = przedzialDla(v)!;
  const kolor = v > 50 ? '#b91c1c' : v > 20 ? '#ea580c' : '#e0a100';
  return (
    <section aria-labelledby="szybki-mandat" className="flex min-w-0 flex-col gap-4 rounded-3xl bg-white p-6 text-slate-900 shadow-[0_14px_34px_-24px_rgba(15,36,56,0.55)] dark:bg-slate-900 dark:text-white dark:ring-1 dark:ring-slate-800">
      <h3 id="szybki-mandat" className="flex items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-rust-100 text-rust-700">
          <Gauge className="h-6 w-6" aria-hidden="true" />
        </span>
        Jaki grozi mandat?
      </h3>
      <svg viewBox="0 0 220 124" aria-hidden="true" className="mx-auto block w-full max-w-[15.5rem]">
        <path d="M20 112A90 90 0 0 1 200 112" fill="none" strokeWidth="18" strokeLinecap="round" className="stroke-slate-200 dark:stroke-slate-700" />
        <path d="M20 112A90 90 0 0 1 200 112" fill="none" stroke={kolor} strokeWidth="18" strokeLinecap="round" pathLength={100} strokeDasharray={`${(v / 80) * 100} 200`} />
        <path d="M110 112V46" strokeWidth="6" strokeLinecap="round" transform={`rotate(${(v / 80) * 180 - 90} 110 112)`} className="stroke-steel-900 dark:stroke-white" />
        <circle cx="110" cy="112" r="10" className="fill-steel-900 dark:fill-white" />
      </svg>
      <Suwak id="sm-v" etykieta="Za szybko o" opis={`${v} km/h`} wartosc={v} min={1} max={80} krok={1} ustaw={setV} />
      <Wynik
        etykieta="Mandat"
        wynik={zl(p.kwota)}
        bok={
          <>
            punkty karne
            <b className="block text-xl text-slate-900 dark:text-white">{p.punkty}</b>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-slate-600 dark:text-slate-400">
        <span>{p.recydywa ? `W recydywie ${zl(p.recydywa)}` : 'Stawka za prędkość'}</span>
        <Link href="/mandaty/" className="inline-flex min-h-11 items-center gap-1 font-bold text-steel-700 hover:underline dark:text-steel-300">
          Wszystkie mandaty {strzalka}
        </Link>
      </div>
    </section>
  );
}
