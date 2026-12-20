'use client';
// Panel → SEO → Raport z Google → „Strony do poprawy”.
// Strony, które Google często pokazuje, ale mało kto w nie klika. Zwykle winny jest tytuł:
// nie zawiera słów, które ludzie wpisują. Tu można go poprawić – zapis trafia do data/seo-tytuly.json
// i po przebudowie (ok. 3–5 minut) Google zobaczy nowy tytuł przy następnej wizycie.
import { useEffect, useState } from 'react';
import { Pencil, Save, X, MousePointerClick } from 'lucide-react';
import { ApiPelne, czytajJson, input, etykieta, przyciskD, przyciskG, zapiszPlik } from './wspolne';
import type { StronaDoPoprawy } from '@/lib/search-console';
import type { NadpisanieSeo } from '@/lib/seo-tytuly';

const PLIK = 'data/seo-tytuly.json';
const KONCOWKA = ' | MotoRaport';
const fmt = (n: number) => Math.round(n).toLocaleString('pl-PL');
const proc = (n: number) => `${(n * 100).toLocaleString('pl-PL', { maximumFractionDigits: 1 })}%`;

/** Tytuł da się zmienić z panelu tylko na kartach modeli, poradnikach i wpisach aktualności */
const daSieZmienic = (a: string) => /^\/(marki\/[^/]+\/[^/]+|poradniki\/[^/]+|aktualnosci\/[^/]+)\/$/.test(a);

function Edytor({ s, api, branch, zamknij }: { s: StronaDoPoprawy; api: ApiPelne; branch: string; zamknij: () => void }) {
  const [tytul, setTytul] = useState('');
  const [opis, setOpis] = useState('');
  const [teraz, setTeraz] = useState<{ tytul: string; opis: string } | null>(null);
  const [stan, setStan] = useState<'' | 'zapisuje' | 'ok' | 'blad'>('');

  // Obecny tytuł i opis odczytujemy z żywej strony
  useEffect(() => {
    fetch(s.klucz, { cache: 'no-store' })
      .then((r) => r.text())
      .then((html) => {
        const d = new DOMParser().parseFromString(html, 'text/html');
        const t = (d.querySelector('title')?.textContent || '').replace(KONCOWKA, '').trim();
        const o = d.querySelector('meta[name="description"]')?.getAttribute('content') || '';
        setTeraz({ tytul: t, opis: o });
        setTytul(t);
        setOpis(o);
      })
      .catch(() => setTeraz({ tytul: '', opis: '' }));
  }, [s.klucz]);

  async function zapisz() {
    setStan('zapisuje');
    try {
      let dane: Record<string, NadpisanieSeo> = {};
      let sha: string | undefined;
      try {
        const j = await czytajJson<Record<string, NadpisanieSeo>>(api, PLIK, branch);
        dane = j.dane;
        sha = j.sha;
      } catch {
        /* plik jeszcze nie istnieje */
      }
      dane[s.klucz] = { tytul: tytul.trim(), opis: opis.trim(), zmieniono: new Date().toISOString().slice(0, 10) };
      await zapiszPlik(api, PLIK, JSON.stringify(dane, null, 2) + '\n', `Panel: nowy tytuł w Google dla ${s.klucz}`, branch, sha);
      setStan('ok');
    } catch {
      setStan('blad');
    }
  }

  const dl = tytul.trim().length + KONCOWKA.length;
  return (
    <div className="mt-2 space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
      {s.frazy.length > 0 && (
        <p className="text-xs text-slate-600 dark:text-slate-300">
          <strong>Ludzie wpisują:</strong> {s.frazy.map((f) => `„${f}”`).join(', ')}. Użyj tych słów w tytule – najlepiej na początku.
        </p>
      )}
      <div>
        <label className={etykieta} htmlFor={`t-${s.klucz}`}>
          Tytuł w Google
        </label>
        <input id={`t-${s.klucz}`} className={input} value={tytul} onChange={(e) => setTytul(e.target.value)} placeholder={teraz?.tytul || 'Wczytuję obecny tytuł…'} />
        <p className={`text-xs mt-1 ${dl > 60 ? 'text-rose-600' : 'text-slate-500'}`}>
          {dl} znaków razem z „{KONCOWKA.trim()}” {dl > 60 ? '– za długi, Google utnie końcówkę (celuj w max 60)' : '(dobrze: do 60)'}
        </p>
      </div>
      <div>
        <label className={etykieta} htmlFor={`o-${s.klucz}`}>
          Opis pod tytułem
        </label>
        <textarea id={`o-${s.klucz}`} className={input} rows={2} value={opis} onChange={(e) => setOpis(e.target.value)} />
        <p className={`text-xs mt-1 ${opis.length > 160 || opis.length < 110 ? 'text-amber-700' : 'text-slate-500'}`}>{opis.length} znaków (najlepiej 120–160)</p>
      </div>
      <p className="text-xs text-slate-500">Dobry tytuł: słowa z wyszukiwania + konkretna korzyść, np. „Golf IV – usterki, silniki, na co uważać”.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={przyciskG} disabled={stan === 'zapisuje' || !tytul.trim()} onClick={zapisz}>
          <Save className="w-4 h-4" aria-hidden="true" /> {stan === 'zapisuje' ? 'Zapisuję…' : 'Zapisz nowy tytuł'}
        </button>
        <button type="button" className={przyciskD} onClick={zamknij}>
          <X className="w-4 h-4" aria-hidden="true" /> Zamknij
        </button>
      </div>
      {stan === 'ok' && <p className="text-xs text-emerald-700 dark:text-emerald-400">Zapisane. Strona przebuduje się w ciągu kilku minut, Google zauważy zmianę zwykle w ciągu kilku dni.</p>}
      {stan === 'blad' && <p className="text-xs text-rose-600">Nie udało się zapisać. Spróbuj ponownie za chwilę.</p>}
    </div>
  );
}

export default function StronyDoPoprawy({ strony, api, branch }: { strony: StronaDoPoprawy[]; api?: ApiPelne; branch?: string }) {
  const [otwarta, setOtwarta] = useState('');
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
        <MousePointerClick className="w-4 h-4 text-rust-600" aria-hidden="true" /> Strony do poprawy: często widoczne, rzadko klikane
      </h3>
      <p className="text-xs text-slate-500">
        Google pokazuje te strony wielu osobom, ale mało kto w nie klika – zwykle przez tytuł, który nie odpowiada na to, czego ludzie szukają. Lista zaczyna się od stron, na których tracisz najwięcej
        kliknięć. Poprawa tytułu to najszybszy sposób na więcej odwiedzin bez pisania nowych tekstów.
      </p>
      {strony.length === 0 ? (
        <p className="text-xs text-slate-500">Brak takich stron w tym okresie – albo Google jeszcze ma za mało danych. Zajrzyj ponownie za tydzień.</p>
      ) : (
        <ul className="space-y-2">
          {strony.map((s) => (
            <li key={s.klucz} className="rounded-xl ring-1 ring-slate-200 dark:ring-slate-800 p-3">
              <div className="flex flex-wrap items-start gap-2">
                <a href={s.klucz} target="_blank" rel="noopener" className="flex-1 min-w-0 text-sm font-semibold text-steel-700 dark:text-steel-300 underline break-all">
                  {s.klucz}
                </a>
                {api && branch && daSieZmienic(s.klucz) ? (
                  <button type="button" className={przyciskD} onClick={() => setOtwarta(otwarta === s.klucz ? '' : s.klucz)}>
                    <Pencil className="w-4 h-4" aria-hidden="true" /> Popraw tytuł
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">tytuł tej strony zmienisz z pomocą Claude</span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {fmt(s.wyswietlenia)} wyświetleń, {fmt(s.klikniecia)} kliknięć · klika {proc(s.ctr)} (typowo na tej pozycji ok. {proc(s.oczekiwanyCtr)}) · pozycja{' '}
                {s.pozycja.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} · <strong>możliwe ok. +{fmt(s.utracone)} kliknięć</strong>
              </p>
              {s.frazy.length > 0 && otwarta !== s.klucz && <p className="mt-1 text-xs text-slate-500">Frazy: {s.frazy.join(' · ')}</p>}
              {otwarta === s.klucz && api && branch && <Edytor s={s} api={api} branch={branch} zamknij={() => setOtwarta('')} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
