'use client';
import { useEffect, useState } from 'react';

// Link w stopce: ponownie otwiera okienko zgód Google, żeby czytelnik mógł zmienić albo cofnąć zgodę.
// Pokazuje się dopiero, gdy okienko Google naprawdę działa (wiadomość opublikowana w AdSense → Prywatność i wiadomości).

type Googlefc = { callbackQueue?: unknown[]; showRevocationMessage?: () => void };
const fc = () => (window as unknown as { googlefc?: Googlefc }).googlefc;

export default function UstawieniaPrywatnosciGoogle({ etykieta = 'Ustawienia cookies' }: { etykieta?: string }) {
  const [gotowe, setGotowe] = useState(false);
  useEffect(() => {
    const w = window as unknown as { googlefc?: Googlefc };
    w.googlefc = w.googlefc || {};
    w.googlefc.callbackQueue = w.googlefc.callbackQueue || [];
    w.googlefc.callbackQueue.push({ CONSENT_API_READY: () => setGotowe(!!fc()?.showRevocationMessage) });
  }, []);
  if (!gotowe) return null;
  return (
    <li>
      <button
        type="button"
        onClick={() => {
          const g = fc();
          if (g?.showRevocationMessage) g.callbackQueue?.push(g.showRevocationMessage);
        }}
        className="hover:text-steel-600 dark:hover:text-steel-300 transition-colors"
      >
        {etykieta}
      </button>
    </li>
  );
}
