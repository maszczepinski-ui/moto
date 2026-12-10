'use client';
// Ekran logowania do panelu: odcisk palca / Face ID (passkey) albo kod wysłany na e-mail.
import { useEffect, useState } from 'react';
import { startAuthentication } from '@simplewebauthn/browser';
import { Fingerprint, Mail, LayoutDashboard, AlertTriangle, RefreshCw } from 'lucide-react';
import { input, karta, etykieta } from '@/components/admin/wspolne';
import { panelFetch } from '@/lib/panel-klient';
import { site } from '@/config/site';

type Stan = { zalogowany: boolean; brakUstawien: string[]; email: string; maKlucze: boolean };

export default function Logowanie({ onZalogowano }: { onZalogowano: () => void }) {
  const [stan, setStan] = useState<Stan | null>(null);
  const [kodWyslany, setKodWyslany] = useState(false);
  const [kod, setKod] = useState('');
  const [praca, setPraca] = useState(false);
  const [blad, setBlad] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    panelFetch('/api/panel/sesja/')
      .then((r) => r.json())
      .then((s: Stan) => (s.zalogowany ? onZalogowano() : setStan(s)))
      .catch(() => setBlad('Nie mogę połączyć się z serwerem. Odśwież stronę.'));
  }, [onZalogowano]);

  async function wynik(r: Response) {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.blad || `Błąd ${r.status}`);
    return j;
  }

  async function passkey() {
    setPraca(true);
    setBlad('');
    try {
      const { opcje, id } = await wynik(await panelFetch('/api/panel/passkey/logowanie/'));
      const odpowiedz = await startAuthentication({ optionsJSON: opcje });
      await wynik(await panelFetch('/api/panel/passkey/logowanie/', { method: 'POST', body: JSON.stringify({ id, odpowiedz }) }));
      onZalogowano();
    } catch (e) {
      const n = (e as Error).name;
      setBlad(n === 'NotAllowedError' || n === 'AbortError' ? 'Anulowano albo nie rozpoznano odcisku. Spróbuj jeszcze raz albo użyj kodu z e-maila.' : (e as Error).message);
    } finally {
      setPraca(false);
    }
  }

  async function wyslijKod() {
    setPraca(true);
    setBlad('');
    try {
      await wynik(await panelFetch('/api/panel/kod/', { method: 'POST', body: '{}' }));
      setKodWyslany(true);
      setInfo(`Wysłałem kod na ${stan?.email}. Sprawdź skrzynkę (także spam).`);
    } catch (e) {
      setBlad((e as Error).message);
    } finally {
      setPraca(false);
    }
  }

  async function sprawdzKod() {
    setPraca(true);
    setBlad('');
    try {
      await wynik(await panelFetch('/api/panel/kod/', { method: 'POST', body: JSON.stringify({ kod: kod.trim() }) }));
      onZalogowano();
    } catch (e) {
      setBlad((e as Error).message);
    } finally {
      setPraca(false);
    }
  }

  const przyciskGlowny = 'w-full inline-flex items-center justify-center gap-2 bg-steel-600 hover:bg-steel-700 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-xl shadow-sm transition';
  const przyciskDrugi = 'w-full inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-800 ring-1 ring-slate-300 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 font-semibold px-4 py-2.5 rounded-xl transition';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-steel-600 text-white shadow-lg shadow-steel-600/20">
            <LayoutDashboard className="w-6 h-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Panel {site.name}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Zaloguj się, żeby zarządzać stroną.</p>
        </div>

        {blad && (
          <div role="alert" className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm ring-1 bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-900">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" /> <span>{blad}</span>
          </div>
        )}

        <section className={karta}>
          {!stan && !blad && (
            <p className="text-sm text-slate-500 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" /> Sprawdzam…
            </p>
          )}

          {stan && stan.brakUstawien.length > 0 && (
            <div className="text-sm text-slate-700 dark:text-slate-300 space-y-2">
              <p className="font-semibold">Logowanie nie jest jeszcze ustawione.</p>
              <p>W Vercelu (Settings → Environment Variables) brakuje: <b>{stan.brakUstawien.join(', ')}</b>. Dodaj je, zrób Redeploy i odśwież tę stronę.</p>
            </div>
          )}

          {stan && !stan.brakUstawien.length && (
            <>
              {stan.maKlucze && (
                <button type="button" onClick={passkey} disabled={praca} className={przyciskGlowny}>
                  <Fingerprint className="w-5 h-5" aria-hidden="true" /> Zaloguj odciskiem palca / Face ID
                </button>
              )}

              {!kodWyslany ? (
                <button type="button" onClick={wyslijKod} disabled={praca} className={stan.maKlucze ? przyciskDrugi : przyciskGlowny}>
                  <Mail className="w-4 h-4" aria-hidden="true" /> {stan.maKlucze ? 'Nie mam tego urządzenia – wyślij kod na e-mail' : 'Wyślij kod logowania na e-mail'}
                </button>
              ) : (
                <div className="space-y-3">
                  {info && <p className="text-sm text-slate-600 dark:text-slate-300">{info}</p>}
                  <div>
                    <label htmlFor="p-kod" className={etykieta}>
                      Kod z maila
                    </label>
                    <input
                      id="p-kod"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={kod}
                      onChange={(e) => setKod(e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && kod.length === 6 && !praca && sprawdzKod()}
                      className={`${input} text-center text-2xl tracking-[0.5em] font-mono`}
                      placeholder="••••••"
                    />
                  </div>
                  <button type="button" onClick={sprawdzKod} disabled={kod.length !== 6 || praca} className={przyciskGlowny}>
                    {praca ? 'Sprawdzam…' : 'Zaloguj'}
                  </button>
                  <button type="button" onClick={wyslijKod} disabled={praca} className="w-full text-xs font-semibold text-slate-500 hover:text-slate-700">
                    Wyślij nowy kod
                  </button>
                </div>
              )}
              {!stan.maKlucze && <p className="text-xs text-slate-500">Po zalogowaniu możesz włączyć logowanie odciskiem palca / Face ID na tym urządzeniu.</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
