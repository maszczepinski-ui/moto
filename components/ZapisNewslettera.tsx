'use client';
// Formularz zapisu na newsletter „Tydzień w motoryzacji” (piątkowy przegląd newsów).
// Pokazujemy go tylko, gdy wysyłka e-maili jest skonfigurowana (sprawdza to strona-rodzic w czasie budowy).
import { useRef, useState } from 'react';
import { Mail, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function ZapisNewslettera({ zrodlo, kompakt = false }: { zrodlo: string; kompakt?: boolean }) {
  const [email, setEmail] = useState('');
  const [zgoda, setZgoda] = useState(false);
  const [pulapka, setPulapka] = useState('');
  const [stan, setStan] = useState<'' | 'wysyla' | 'ok'>('');
  const [blad, setBlad] = useState('');
  const start = useRef(Date.now());

  async function wyslij(e: React.FormEvent) {
    e.preventDefault();
    setBlad('');
    if (!zgoda) return setBlad('Zaznacz zgodę na otrzymywanie newslettera.');
    setStan('wysyla');
    try {
      const r = await fetch('/api/newsletter/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, zgoda, strona: pulapka, czas: Date.now() - start.current, zrodlo })
      });
      const j = await r.json();
      if (j.ok) setStan('ok');
      else {
        setBlad(j.blad || 'Coś poszło nie tak.');
        setStan('');
      }
    } catch {
      setBlad('Brak połączenia – spróbuj ponownie.');
      setStan('');
    }
  }

  return (
    <section className={`rounded-3xl bg-steel-700 text-white ${kompakt ? 'p-5' : 'p-6 sm:p-8'}`} aria-labelledby={`nl-${zrodlo}`}>
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 flex-shrink-0 rounded-xl bg-rust-600 flex items-center justify-center">
          <Mail className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 id={`nl-${zrodlo}`} className={`${kompakt ? 'text-lg' : 'text-xl sm:text-2xl'} font-extrabold`}>
            Tydzień w motoryzacji – co piątek na maila
          </h2>
          <p className="text-sm text-slate-300">Premiery, akcje serwisowe i zmiany w przepisach z całego tygodnia w jednym krótkim e-mailu. Za darmo, wypisujesz się jednym kliknięciem.</p>
        </div>
      </div>
      {stan === 'ok' ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Sprawdź skrzynkę i kliknij link potwierdzający (zajrzyj też do spamu).
        </p>
      ) : (
        <form onSubmit={wyslij} className="mt-4 space-y-3" noValidate>
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor={`nl-email-${zrodlo}`} className="sr-only">
              Twój e-mail
            </label>
            <input
              id={`nl-email-${zrodlo}`}
              type="email"
              required
              autoComplete="email"
              placeholder="Twój e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 min-w-0 rounded-xl px-4 py-3 text-slate-900 bg-white placeholder:text-slate-400"
            />
            <button type="submit" disabled={stan === 'wysyla'} className="rounded-xl bg-rust-600 hover:bg-rust-700 disabled:opacity-60 px-5 py-3 font-bold">
              {stan === 'wysyla' ? 'Zapisuję…' : 'Zapisz mnie'}
            </button>
          </div>
          {/* pułapka na boty – niewidoczna dla ludzi */}
          <input type="text" tabIndex={-1} autoComplete="off" value={pulapka} onChange={(e) => setPulapka(e.target.value)} className="hidden" aria-hidden="true" />
          <label className="flex items-start gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={zgoda} onChange={(e) => setZgoda(e.target.checked)} className="mt-0.5" />
            <span>
              Zgadzam się na otrzymywanie newslettera MotoRaport na podany adres (raz w tygodniu). Szczegóły w{' '}
              <Link href="/prywatnosc/#newsletter" className="underline">
                polityce prywatności
              </Link>
              .
            </span>
          </label>
          {blad && <p className="text-sm text-rose-300">{blad}</p>}
        </form>
      )}
    </section>
  );
}
