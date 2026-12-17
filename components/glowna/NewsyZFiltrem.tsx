'use client';
import { useState } from 'react';
import Link from 'next/link';

// „Najnowsze” na stronie głównej: kafle ze zdjęciami i przyciski działów (filtr działa od razu, bez przeładowania strony).

export interface NewsKafel {
  slug: string;
  typ: string;
  dzial: string;
  tytul: string;
  data: string;
  zdjecie: string;
  alt: string;
}

export default function NewsyZFiltrem({ lista, dzialy, ile = 6 }: { lista: NewsKafel[]; dzialy: { typ: string; nazwa: string }[]; ile?: number }) {
  const [typ, setTyp] = useState('');
  const widoczne = lista.filter((n) => !typ || n.typ === typ).slice(0, ile);
  return (
    <div className="space-y-5">
      <div role="group" aria-label="Filtr wiadomości" className="flex flex-wrap gap-2">
        {[{ typ: '', nazwa: 'Wszystkie' }, ...dzialy].map((d) => (
          <button
            key={d.typ}
            type="button"
            aria-pressed={typ === d.typ}
            onClick={() => setTyp(d.typ)}
            className={`min-h-11 rounded-full px-4 font-bold ${typ === d.typ ? 'bg-steel-700 text-white' : 'bg-white text-slate-900 hover:bg-steel-100 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800'}`}
          >
            {d.nazwa}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {widoczne.map((n) => (
          <li key={n.slug}>
            <Link
              href={`/aktualnosci/${n.slug}/`}
              className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_14px_34px_-24px_rgba(15,36,56,0.55)] transition hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={n.zdjecie} alt={n.alt} width={800} height={500} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
              <span className="flex flex-1 flex-col gap-1.5 p-5">
                <span className="text-sm">
                  <b className="text-rust-600 dark:text-rust-400">{n.dzial}</b> <span className="text-slate-600 dark:text-slate-400">· {n.data}</span>
                </span>
                <span className="text-lg font-extrabold leading-snug tracking-tight text-slate-900 group-hover:underline dark:text-white">{n.tytul}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
