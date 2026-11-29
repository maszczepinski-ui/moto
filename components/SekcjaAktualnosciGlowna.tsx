import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { aktualnosciTypu } from '@/lib/aktualnosci';
import { KartaAktualnosci } from '@/components/aktualnosci/ListaAktualnosci';

// Strona główna: 3 najnowsze poradniki zakupowe („Jakie auto do X zł”) z działu Aktualności.
// Wiadomości (akcje serwisowe, komunikaty, premiery) mają osobny dział wyżej – SekcjaNewsowGlowna.
// Bez opublikowanych poradników zakupowych sekcja się nie pokazuje.
export default function SekcjaAktualnosciGlowna() {
  const lista = aktualnosciTypu('jakie-auto').slice(0, 3);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="aktualnosci-glowna" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="aktualnosci-glowna" className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Jakie auto kupić?
          </h2>
          <p className="text-sm text-slate-500">Modele z&nbsp;realnymi cenami z&nbsp;polskich ogłoszeń – spalanie, polecane silniki, plusy i&nbsp;minusy.</p>
        </div>
        <Link href="/aktualnosci/jakie-auto/" className="inline-flex items-center gap-1 text-sm font-bold text-sky-700 dark:text-sky-300 hover:underline">
          Wszystkie poradniki zakupowe <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {lista.map((a) => (
          <li key={a.slug}>
            <KartaAktualnosci a={a} />
          </li>
        ))}
      </ul>
    </section>
  );
}
