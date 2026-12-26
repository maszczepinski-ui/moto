import Okruszki, { type Okruszek } from '@/components/Okruszki';
import RysunekOpony from '@/components/opony/RysunekOpony';

// Jasny nagłówek („Tablica”, 25.12.2026) stron doboru opon: okruszki, tytuł, opis, krótkie fakty i opona z felgą po prawej
export default function NaglowekOpon({ okruszki, tytul, opis, fakty, plakietka }: {
  okruszki: Okruszek[];
  tytul: string;
  opis: string;
  fakty: string[];
  plakietka?: { gora: string; dol: string };
}) {
  return (
    <section className="relative overflow-hidden bg-steel-50 border-b border-steel-100 text-slate-950">
      <div className="relative max-w-6xl mx-auto px-4 pt-8 pb-28 sm:pt-10 sm:pb-32 flex items-center justify-between gap-8">
        <div className="max-w-2xl space-y-4 relative z-10">
          <div className="pr-24 sm:pr-0 [&_nav]:text-slate-600 [&_span]:text-slate-600 [&_a:hover]:text-slate-950">
            <Okruszki sciezka={okruszki} />
          </div>
          <h1 className="font-naglowek text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] text-steel-800 pr-24 sm:pr-0">{tytul}</h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed">{opis}</p>
          <ul className="flex flex-wrap gap-2 pt-1">
            {fakty.map((f) => (
              <li key={f} className="text-[13px] font-semibold px-3 py-1.5 rounded-full bg-white text-steel-800 ring-1 ring-steel-200">
                {f}
              </li>
            ))}
          </ul>
        </div>
        {/* telefon: opona wystaje z prawego górnego rogu */}
        <RysunekOpony className="sm:hidden absolute -top-6 -right-16 w-48 h-48 opacity-90" akcent={false} />
        <div className="hidden sm:block relative flex-none w-[260px] lg:w-[300px] h-[220px]">
          <RysunekOpony className="absolute -top-12 -right-8 w-[300px] h-[300px] lg:w-[330px] lg:h-[330px]" etykieta="Opona z felgą" />
          {plakietka && (
            <div className="absolute left-0 bottom-0 bg-rust-500 text-slate-950 rounded-2xl px-4 py-2.5 shadow-lg">
              <div className="text-[11px] font-semibold opacity-85">{plakietka.gora}</div>
              <div className="text-lg font-extrabold">{plakietka.dol}</div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
