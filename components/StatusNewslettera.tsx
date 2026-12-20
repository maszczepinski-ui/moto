'use client';
// Komunikat po kliknięciu linku z e-maila (?status=potwierdzone / wygaslo / wypisano / blad)
import { useEffect, useState } from 'react';

const TEKST: Record<string, { t: string; kolor: string }> = {
  potwierdzone: { t: 'Gotowe! Pierwszy newsletter dostaniesz w najbliższy piątek.', kolor: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' },
  wypisano: { t: 'Wypisano. Twój adres został usunięty i nie dostaniesz już newslettera.', kolor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
  wygaslo: { t: 'Link wygasł (ważny 7 dni). Zapisz się jeszcze raz poniżej.', kolor: 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' },
  blad: { t: 'Coś poszło nie tak. Spróbuj ponownie za chwilę.', kolor: 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200' }
};

export default function StatusNewslettera() {
  const [s, setS] = useState('');
  useEffect(() => {
    setS(new URLSearchParams(window.location.search).get('status') || '');
  }, []);
  const k = TEKST[s];
  return k ? <p className={`rounded-2xl p-4 text-sm font-semibold ${k.kolor}`}>{k.t}</p> : null;
}
