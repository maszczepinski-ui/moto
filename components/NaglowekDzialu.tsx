import type { ReactNode } from 'react';
import ZdjecieTla from '@/components/ZdjecieTla';
import type { KluczZdjecia } from '@/config/zdjecia';

// Nagłówek działu (koszt trasy, ładowarki, mandaty, kalkulatory…) w jasnym układzie „Tablica” (25.12.2026):
// biały kafel, tekst po lewej, zdjęcie po prawej – spójnie ze stroną główną.
export default function NaglowekDzialu({ zdjecie, nadtytul, tytul, opis, children }: { zdjecie: KluczZdjecia; nadtytul: string; tytul: string; opis: string; children?: ReactNode }) {
  return (
    <section className="grid overflow-hidden rounded-[28px] bg-white ring-1 ring-slate-200 md:grid-cols-[1.35fr_1fr]">
      <div className="space-y-4 p-6 sm:p-10">
        <span className="inline-block rounded-full bg-rust-100 px-3 py-1 text-sm font-semibold text-rust-800">{nadtytul}</span>
        <h1 className="font-naglowek text-4xl font-bold leading-[1.02] text-steel-800 text-balance sm:text-5xl">{tytul}</h1>
        <p className="max-w-[60ch] text-lg leading-relaxed text-slate-700">{opis}</p>
        {children}
      </div>
      <div className="relative hidden min-h-[240px] bg-steel-50 md:block" aria-hidden="true">
        <ZdjecieTla klucz={zdjecie} priorytet />
      </div>
    </section>
  );
}
