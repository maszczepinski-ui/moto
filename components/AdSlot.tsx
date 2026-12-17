'use client';
import { useEffect, useRef, useState } from 'react';
import { toUrzadzenieAdmina } from '@/lib/admin-urzadzenie';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

// Miejsce na reklamę AdSense.
// • Wysokość jest zarezerwowana z góry, żeby strona nie „skakała” (CLS).
// • Reklama wczytuje się dopiero, gdy czytelnik się do niej zbliża – strona otwiera się szybciej.
//   Miejsce ukryte na danym ekranie (np. tylko na komputer) w ogóle nie wysyła zapytania do Google.
// • Gdy Google nie ma reklamy, całe miejsce znika (reguła w app/globals.css).
// • Na urządzeniu admina zamiast reklamy jest szara ramka – klikanie we własne reklamy grozi blokadą konta AdSense.
export default function AdSlot({ klient, slot, wysokosc = 280, className = '' }: { klient: string; slot: string; wysokosc?: number; className?: string }) {
  const ref = useRef<HTMLModElement>(null);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (toUrzadzenieAdmina()) {
      setAdmin(true);
      return;
    }
    const el = ref.current;
    if (!el || el.dataset.zaladowany) return;
    const obserwator = new IntersectionObserver(
      (wpisy) => {
        if (!wpisy.some((w) => w.isIntersecting) || !el.offsetWidth) return;
        obserwator.disconnect();
        el.dataset.zaladowany = '1';
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
          /* skrypt AdSense jest zablokowany – nic się nie dzieje */
        }
      },
      { rootMargin: '600px 0px' }
    );
    obserwator.observe(el);
    return () => obserwator.disconnect();
  }, []);
  return (
    <aside aria-label="Reklama" className={`miejsce-reklamy w-full ${className}`} style={{ minHeight: wysokosc }}>
      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Reklama</div>
      {admin ? (
        <div
          className="flex items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500 dark:text-slate-400 p-4"
          style={{ minHeight: wysokosc - 20 }}
        >
          Tu jest reklama. Na Twoim urządzeniu jest ukryta, żeby chronić konto AdSense przed własnymi kliknięciami.
        </div>
      ) : (
        <ins
          ref={ref}
          className="adsbygoogle"
          style={{ display: 'block', minHeight: wysokosc - 20 }}
          data-ad-client={klient}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      )}
    </aside>
  );
}
