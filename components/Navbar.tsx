import Link from 'next/link';
import { site } from '@/config/site';
import { menuGlowne } from '@/lib/menu';
import MenuGlowne from '@/components/MenuGlowne';
import { marka, pokazModul } from '@/lib/panel';
import { ScanSearch } from 'lucide-react';
import LogoMarka from '@/components/LogoMarka';
import PrzelacznikJezyka from '@/components/obce/PrzelacznikJezyka';
import { wszystkieOdpowiedniki } from '@/lib/tlumaczenia';

export default function Navbar() {
  const m = marka();
  const ciemne = m.logoCiemne || m.logo;
  const vin = pokazModul('vin', { slug: 'naglowek', marka: '', model: '' });
  return (
    // Układ „Tablica” (25.12.2026): nagłówek jako biały kafel nad szarym tłem strony
    <header className="sticky top-0 z-50 bg-[#f6f7f9]/90 px-4 pt-3 pb-1 backdrop-blur dark:bg-slate-950/90">
      <div className="max-w-[70rem] mx-auto h-16 px-3 sm:px-5 flex items-center justify-between gap-3 rounded-2xl bg-white ring-1 ring-slate-200 shadow-[0_10px_28px_-24px_rgba(15,36,56,0.45)] dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
        <Link href="/" className="flex items-center gap-2 group min-w-0 flex-shrink-0" aria-label={`${site.name} – strona główna`}>
          {m.logo ? (
            <>
              {/* Logo z panelu admina (zakładka „Logo i ikona”) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.logo} width={200} height={32} alt={m.logoTryb === 'zamiast' ? site.name : ''} className={`h-8 w-auto max-w-[210px] object-contain flex-shrink-0 ${ciemne !== m.logo ? 'dark:hidden' : ''}`} />
              {ciemne !== m.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ciemne} width={200} height={32} alt={m.logoTryb === 'zamiast' ? site.name : ''} className="hidden dark:block h-8 w-auto max-w-[210px] object-contain flex-shrink-0" />
              )}
            </>
          ) : (
            // Domyślne logo: ikona + napis „moto–raport” (components/LogoMarka.tsx)
            <LogoMarka />
          )}
          {m.logo && (
            <div className={`flex flex-col min-w-0 ${m.logoTryb === 'zamiast' ? 'sr-only' : 'max-sm:sr-only'}`}>
              <span className="font-bold text-slate-900 dark:text-white leading-tight">{site.name}</span>
              <span className="hidden md:block xl:hidden text-[11px] font-semibold text-rust-600 dark:text-rust-500 tracking-wide truncate">{site.tagline}</span>
            </div>
          )}
        </Link>
        <div className="flex items-center gap-3">
          {vin && (
            <Link
              href="/sprawdz-vin/"
              className="hidden md:inline-flex xl:hidden whitespace-nowrap items-center gap-2 rounded-full bg-steel-700 px-4 py-2 font-semibold text-white hover:bg-steel-600 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-rust-400 dark:bg-steel-600"
            >
              <ScanSearch className="h-4 w-4 text-rust-300" aria-hidden="true" /> Sprawdź VIN
            </Link>
          )}
          <div className="hidden sm:block">
            <PrzelacznikJezyka jezyk="pl" zestawy={wszystkieOdpowiedniki()} />
          </div>
          <MenuGlowne grupy={menuGlowne()} youtube={site.youtubeChannelUrl} youtubeNazwa={site.youtubeChannelName} />
        </div>
      </div>
    </header>
  );
}
