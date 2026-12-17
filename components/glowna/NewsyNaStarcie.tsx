'use client';
import { useState } from 'react';
import Link from 'next/link';

// Góra strony głównej: duże zdjęcie z najważniejszą wiadomością i cztery miniatury obok.
// Kliknięcie miniatury zmienia dużą wiadomość. Wszystkie tytuły są w kodzie strony od razu (ważne dla Google).

export interface NewsGlowny {
  slug: string;
  dzial: string;
  tytul: string;
  lead: string;
  duze: string;
  male: string;
  alt: string;
}

export default function NewsyNaStarcie({ lista }: { lista: NewsGlowny[] }) {
  const [wybrany, setWybrany] = useState(0);
  return (
    <section aria-label="Najważniejsze wiadomości" className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-4">
      <div className="relative min-h-[26rem] overflow-hidden rounded-3xl bg-steel-800 lg:min-h-[30rem]">
        {lista.map((n, i) => (
          <article key={n.slug} hidden={i !== wybrany} className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={n.duze}
              srcSet={n.male !== n.duze ? `${n.male} 800w, ${n.duze} 1600w` : undefined}
              sizes="(min-width: 1024px) 820px, 100vw"
              alt={n.alt}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-steel-900 via-steel-900/60 via-40% to-transparent to-80%" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-5 text-white sm:p-8">
              <span className="rounded-full bg-rust-600 px-3.5 py-1 text-sm font-bold">{n.dzial}</span>
              <h2 className="max-w-[24ch] text-2xl font-extrabold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">
                <Link href={`/aktualnosci/${n.slug}/`} className="after:absolute after:inset-0">
                  {n.tytul}
                </Link>
              </h2>
              <p className="line-clamp-2 max-w-2xl text-white/90">{n.lead}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {lista.map((n, i) => (
          <button
            key={n.slug}
            type="button"
            aria-pressed={i === wybrany}
            onClick={() => setWybrany(i)}
            className={`flex items-center gap-3.5 rounded-2xl border-2 bg-white p-2.5 text-left transition hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:bg-slate-900 ${
              i === wybrany ? 'border-rust-600' : 'border-transparent'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={n.male} alt="" width={96} height={72} loading="lazy" className="h-[4.5rem] w-24 flex-shrink-0 rounded-xl object-cover" />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-rust-600 dark:text-rust-400">{n.dzial}</span>
              <span className="line-clamp-3 text-sm font-bold leading-snug text-slate-900 dark:text-white">{n.tytul}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
