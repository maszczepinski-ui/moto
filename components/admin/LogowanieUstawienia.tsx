'use client';
// Zakładka „Logowanie”: dodanie odcisku palca / Face ID na tym urządzeniu, lista urządzeń, wylogowanie wszędzie.
import { useCallback, useEffect, useState } from 'react';
import { startRegistration } from '@simplewebauthn/browser';
import { Fingerprint, Trash2, LogOut, ShieldCheck } from 'lucide-react';
import { karta, przyciskG, przyciskD } from '@/components/admin/wspolne';
import { panelFetch } from '@/lib/panel-klient';

type Klucz = { id: string; nazwa: string; dodano: string; uzyto?: string };
const data = (d?: string) => (d ? new Date(d).toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export default function LogowanieUstawienia({ onWylogowano }: { onWylogowano: () => void }) {
  const [lista, setLista] = useState<Klucz[] | null>(null);
  const [kom, setKom] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [praca, setPraca] = useState(false);

  const wczytaj = useCallback(async () => {
    const r = await panelFetch('/api/panel/klucze/');
    if (r.ok) setLista((await r.json()).klucze);
  }, []);
  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  async function dodaj() {
    setPraca(true);
    setKom(null);
    try {
      const r = await panelFetch('/api/panel/passkey/dodaj/');
      const { opcje, id, blad } = await r.json();
      if (!r.ok) throw new Error(blad);
      const odpowiedz = await startRegistration({ optionsJSON: opcje });
      const r2 = await panelFetch('/api/panel/passkey/dodaj/', { method: 'POST', body: JSON.stringify({ id, odpowiedz }) });
      const j = await r2.json();
      if (!r2.ok) throw new Error(j.blad);
      setKom({ ok: true, tekst: 'Gotowe. Następnym razem zalogujesz się na tym urządzeniu odciskiem palca / Face ID.' });
      wczytaj();
    } catch (e) {
      const n = (e as Error).name;
      setKom({
        ok: false,
        tekst: n === 'InvalidStateError' ? 'To urządzenie jest już dodane.' : n === 'NotAllowedError' || n === 'AbortError' ? 'Anulowano. Spróbuj jeszcze raz.' : (e as Error).message || 'Nie udało się.'
      });
    } finally {
      setPraca(false);
    }
  }

  async function usun(k: Klucz) {
    if (!confirm(`Usunąć logowanie odciskiem palca dla „${k.nazwa}”?`)) return;
    await panelFetch(`/api/panel/klucze/?id=${encodeURIComponent(k.id)}`, { method: 'DELETE' });
    wczytaj();
  }

  async function wylogujWszedzie() {
    if (!confirm('Wylogować panel na wszystkich urządzeniach (także tym)? Zalogujesz się ponownie odciskiem palca albo kodem z e-maila.')) return;
    await panelFetch('/api/panel/sesja/?wszystkie=1', { method: 'DELETE' });
    onWylogowano();
  }

  return (
    <div className="space-y-6">
      <section className={karta}>
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Fingerprint className="w-5 h-5" /> Odcisk palca / Face ID
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Dodaj to urządzenie, a następnym razem zalogujesz się jednym dotknięciem – bez kodu z maila. Zrób to na telefonie i na komputerze, z których korzystasz.
        </p>
        <button type="button" onClick={dodaj} disabled={praca} className={przyciskG}>
          <Fingerprint className="w-4 h-4" /> Dodaj to urządzenie
        </button>
        {kom && <p className={`text-sm ${kom.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{kom.tekst}</p>}

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {lista?.length === 0 && <p className="text-sm text-slate-500 py-2">Nie dodano jeszcze żadnego urządzenia.</p>}
          {lista?.map((k) => (
            <div key={k.id} className="flex items-center gap-3 py-2.5">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{k.nazwa}</p>
                <p className="text-xs text-slate-500">
                  Dodano: {data(k.dodano)} · Ostatnio użyto: {data(k.uzyto)}
                </p>
              </div>
              <button type="button" onClick={() => usun(k)} className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40" aria-label={`Usuń ${k.nazwa}`}>
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className={karta}>
        <h2 className="text-lg font-bold flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" /> Bezpieczeństwo
        </h2>
        <ul className="text-sm text-slate-600 dark:text-slate-300 list-disc pl-5 space-y-1">
          <li>Logowanie pamięta to urządzenie przez 30 dni.</li>
          <li>Po 5 błędnych próbach logowanie blokuje się na 15 minut.</li>
          <li>Gdy ktoś zaloguje się z nowego urządzenia, dostaniesz maila.</li>
          <li>Token GitHub jest tylko w Vercelu – przeglądarka go nie widzi.</li>
        </ul>
        <button type="button" onClick={wylogujWszedzie} className={przyciskD}>
          <LogOut className="w-4 h-4" /> Wyloguj wszystkie urządzenia
        </button>
      </section>
    </div>
  );
}
