'use client';
// Ekran logowania do panelu: e-mail + hasło, potem kod z aplikacji Authenticator.
// Do tego: pierwsze ustawienie konta i „Nie pamiętam hasła” (oba zaczynają się od kodu wysłanego na e-mail).
import { useEffect, useState, type ReactNode } from 'react';
import { LayoutDashboard, AlertTriangle, RefreshCw, KeyRound, Smartphone, Mail } from 'lucide-react';
import { input, karta, etykieta } from '@/components/admin/wspolne';
import { panelFetch } from '@/lib/panel-klient';
import { site } from '@/config/site';

type Stan = { zalogowany: boolean; brakUstawien: string[]; email: string; maKonto: boolean };
type Tryb = 'haslo' | 'kod' | 'ustaw' | 'odzyskaj';

export const przyciskGlowny =
  'w-full inline-flex items-center justify-center gap-2 bg-steel-600 hover:bg-steel-700 disabled:opacity-50 text-white font-semibold px-4 py-3 rounded-xl shadow-sm transition';
const link = 'text-sm font-semibold text-steel-700 dark:text-steel-300 hover:underline';

async function wyslij(adres: string, body: object) {
  const r = await panelFetch(adres, { method: 'POST', body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.blad || `Błąd ${r.status}`), { odNowa: j.odNowa });
  return j;
}

export function PoleKodu({ id, value, onChange, onEnter, label = 'Kod z aplikacji Authenticator', zapasowy = true }: { id: string; value: string; onChange: (v: string) => void; onEnter?: () => void; label?: string; zapasowy?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={etykieta}>
        {label}
      </label>
      <input
        id={id}
        inputMode={zapasowy ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        autoCapitalize="off"
        maxLength={zapasowy ? 11 : 6}
        value={value}
        onChange={(e) => onChange(zapasowy ? e.target.value.replace(/[^0-9a-zA-Z-]/g, '') : e.target.value.replace(/\D/g, ''))}
        onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
        className={`${input} text-center text-2xl tracking-[0.3em] font-mono`}
        placeholder="123456"
      />
      {zapasowy && <p className="mt-1 text-xs text-slate-500">Nie masz telefonu? Wpisz jeden z kodów zapasowych (np. abcde-fghjk).</p>}
    </div>
  );
}

export function PoleHasla({ id, label, value, onChange, nowe = false, onEnter }: { id: string; label: string; value: string; onChange: (v: string) => void; nowe?: boolean; onEnter?: () => void }) {
  return (
    <div>
      <label htmlFor={id} className={etykieta}>
        {label}
      </label>
      <input id={id} type="password" autoComplete={nowe ? 'new-password' : 'current-password'} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} className={input} />
    </div>
  );
}

/** Kody zapasowe pokazywane tylko raz – po pierwszym ustawieniu i po wygenerowaniu nowych */
export function KodyZapasowe({ kody, onDalej }: { kody: string[]; onDalej: () => void }) {
  const [zapisane, setZapisane] = useState(false);
  const pobierz = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`Kody zapasowe do panelu ${site.name}\nKażdy działa tylko raz. Używasz ich zamiast kodu z aplikacji, gdy nie masz telefonu.\n\n${kody.join('\n')}\n`], { type: 'text/plain' }));
    a.download = 'kody-zapasowe-panel.txt';
    a.click();
  };
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Twoje kody zapasowe – zapisz je teraz</p>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Gdy zgubisz telefon, zalogujesz się jednym z tych kodów zamiast kodu z aplikacji. Każdy działa raz. <b>Więcej ich nie zobaczysz</b> – pobierz plik albo przepisz je na kartkę i schowaj.
      </p>
      <div className="grid grid-cols-2 gap-2 font-mono text-sm bg-slate-50 dark:bg-slate-800 rounded-xl p-3 select-all">
        {kody.map((k) => (
          <span key={k}>{k}</span>
        ))}
      </div>
      <button type="button" onClick={pobierz} className="w-full text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700 rounded-xl py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800">
        Pobierz kody jako plik
      </button>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={zapisane} onChange={(e) => setZapisane(e.target.checked)} /> Zapisałem kody w bezpiecznym miejscu
      </label>
      <button type="button" disabled={!zapisane} onClick={onDalej} className={przyciskGlowny}>
        Dalej
      </button>
    </div>
  );
}

/** Kod QR i sekret do aplikacji Authenticator */
export function KodQr({ qr, sekret }: { qr: string; sekret: string }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Otwórz na telefonie aplikację <b>Google Authenticator</b> (albo Microsoft Authenticator, 2FAS), dotknij <b>+</b> → <b>Zeskanuj kod QR</b> i zeskanuj ten obrazek:
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Kod QR do aplikacji Authenticator" width={200} height={200} className="mx-auto rounded-lg bg-white p-2" />
      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer">Nie możesz zeskanować? Wpisz klucz ręcznie</summary>
        <p className="mt-1 font-mono break-all select-all text-slate-700 dark:text-slate-200">{sekret.replace(/(.{4})/g, '$1 ').trim()}</p>
      </details>
    </div>
  );
}

export default function Logowanie({ onZalogowano }: { onZalogowano: () => void }) {
  const [stan, setStan] = useState<Stan | null>(null);
  const [tryb, setTryb] = useState<Tryb>('haslo');
  const [email, setEmail] = useState('');
  const [haslo, setHaslo] = useState('');
  const [haslo2, setHaslo2] = useState('');
  const [kod, setKod] = useState('');
  const [kodMail, setKodMail] = useState('');
  const [mailWyslany, setMailWyslany] = useState(false);
  const [etap, setEtap] = useState('');
  const [qr, setQr] = useState<{ id: string; qr: string; sekret: string } | null>(null);
  const [kody, setKody] = useState<string[] | null>(null);
  const [praca, setPraca] = useState(false);
  const [blad, setBlad] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    panelFetch('/api/panel/sesja/')
      .then((r) => r.json())
      .then((s: Stan) => {
        if (s.zalogowany) return onZalogowano();
        setStan(s);
        if (!s.maKonto) setTryb('ustaw');
      })
      .catch(() => setBlad('Nie mogę połączyć się z serwerem. Odśwież stronę.'));
  }, [onZalogowano]);

  function zmienTryb(t: Tryb) {
    setTryb(t);
    setBlad('');
    setInfo('');
    setKod('');
    setKodMail('');
    setHaslo('');
    setHaslo2('');
    setMailWyslany(false);
    setQr(null);
  }

  async function akcja(f: () => Promise<void>) {
    setPraca(true);
    setBlad('');
    try {
      await f();
    } catch (e) {
      setBlad((e as Error).message);
      if ((e as { odNowa?: boolean }).odNowa) zmienTryb('haslo');
    } finally {
      setPraca(false);
    }
  }

  const krokHaslo = () =>
    akcja(async () => {
      const j = await wyslij('/api/panel/logowanie/', { krok: 'haslo', email, haslo });
      setEtap(j.etap);
      setHaslo('');
      setTryb('kod');
    });
  const krokKod = () =>
    akcja(async () => {
      const j = await wyslij('/api/panel/logowanie/', { krok: 'kod', etap, kod });
      if (j.uwaga) alert(`${j.uwaga} Po zalogowaniu wygeneruj nowe kody albo ustaw nowy telefon w zakładce „Logowanie”.`);
      onZalogowano();
    });
  const wyslijMail = () =>
    akcja(async () => {
      await wyslij('/api/panel/ustaw/', { krok: 'mail' });
      setMailWyslany(true);
      setInfo(`Wysłałem kod na ${stan?.email}. Sprawdź skrzynkę (także spam).`);
    });
  const ustawHaslo = () =>
    akcja(async () => {
      if (haslo !== haslo2) throw new Error('Hasła nie są takie same.');
      const j = await wyslij('/api/panel/ustaw/', { krok: 'haslo', kodMail, haslo, drugiKrok: tryb === 'odzyskaj' ? kod : undefined });
      setHaslo('');
      setHaslo2('');
      if (tryb === 'odzyskaj') return onZalogowano();
      setQr(j);
      setInfo('');
    });
  const potwierdzQr = () =>
    akcja(async () => {
      const j = await wyslij('/api/panel/ustaw/', { krok: 'potwierdz', id: qr?.id, kod });
      setKody(j.kody);
    });

  const tytul: Record<Tryb, string> = { haslo: 'Zaloguj się', kod: 'Kod z aplikacji', ustaw: 'Pierwsze ustawienie', odzyskaj: 'Nie pamiętam hasła' };

  let tresc: ReactNode = null;
  if (kody) tresc = <KodyZapasowe kody={kody} onDalej={onZalogowano} />;
  else if (tryb === 'haslo')
    tresc = (
      <>
        <div>
          <label htmlFor="p-email" className={etykieta}>
            E-mail
          </label>
          <input id="p-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <PoleHasla id="p-haslo" label="Hasło" value={haslo} onChange={setHaslo} onEnter={() => email && haslo && !praca && krokHaslo()} />
        <button type="button" onClick={krokHaslo} disabled={!email || !haslo || praca} className={przyciskGlowny}>
          <KeyRound className="w-4 h-4" aria-hidden="true" /> {praca ? 'Sprawdzam…' : 'Dalej'}
        </button>
        <button type="button" onClick={() => zmienTryb('odzyskaj')} className={link}>
          Nie pamiętam hasła
        </button>
      </>
    );
  else if (tryb === 'kod')
    tresc = (
      <>
        <p className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
          <Smartphone className="w-4 h-4 mt-0.5 flex-shrink-0" /> Otwórz aplikację Authenticator na telefonie i wpisz 6 cyfr przy „{site.name}”.
        </p>
        <PoleKodu id="p-kod" value={kod} onChange={setKod} onEnter={() => kod.length >= 6 && !praca && krokKod()} />
        <button type="button" onClick={krokKod} disabled={kod.length < 6 || praca} className={przyciskGlowny}>
          {praca ? 'Sprawdzam…' : 'Zaloguj'}
        </button>
        <button type="button" onClick={() => zmienTryb('haslo')} className={link}>
          ← Wróć
        </button>
      </>
    );
  else if (qr)
    tresc = (
      <>
        <KodQr qr={qr.qr} sekret={qr.sekret} />
        <PoleKodu id="p-kod-qr" label="Wpisz 6 cyfr, które pokazała aplikacja" zapasowy={false} value={kod} onChange={setKod} onEnter={() => kod.length === 6 && !praca && potwierdzQr()} />
        <button type="button" onClick={potwierdzQr} disabled={kod.length !== 6 || praca} className={przyciskGlowny}>
          {praca ? 'Sprawdzam…' : 'Potwierdź'}
        </button>
      </>
    );
  else
    tresc = (
      <>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {tryb === 'ustaw'
            ? 'Ustawisz hasło i połączysz panel z aplikacją Authenticator na telefonie. Najpierw potwierdź, że to Ty – wyślę kod na Twój e-mail.'
            : 'Ustawisz nowe hasło. Potrzebujesz kodu z maila i kodu z aplikacji Authenticator (albo kodu zapasowego).'}
        </p>
        {!mailWyslany ? (
          <button type="button" onClick={wyslijMail} disabled={praca} className={przyciskGlowny}>
            <Mail className="w-4 h-4" aria-hidden="true" /> Wyślij kod na e-mail
          </button>
        ) : (
          <>
            {info && <p className="text-sm text-slate-600 dark:text-slate-300">{info}</p>}
            <PoleKodu id="p-kod-mail" label="Kod z maila" zapasowy={false} value={kodMail} onChange={setKodMail} />
            <PoleHasla id="p-nowe" label={`Nowe hasło (min. 12 znaków)`} value={haslo} onChange={setHaslo} nowe />
            <PoleHasla id="p-nowe2" label="Powtórz hasło" value={haslo2} onChange={setHaslo2} nowe />
            {tryb === 'odzyskaj' && <PoleKodu id="p-kod-odz" value={kod} onChange={setKod} />}
            <button type="button" onClick={ustawHaslo} disabled={kodMail.length !== 6 || !haslo || !haslo2 || (tryb === 'odzyskaj' && kod.length < 6) || praca} className={przyciskGlowny}>
              {praca ? 'Sprawdzam…' : tryb === 'ustaw' ? 'Dalej' : 'Zapisz nowe hasło i zaloguj'}
            </button>
            <button type="button" onClick={wyslijMail} disabled={praca} className="w-full text-xs font-semibold text-slate-500 hover:text-slate-700">
              Wyślij nowy kod
            </button>
          </>
        )}
        {stan?.maKonto && (
          <button type="button" onClick={() => zmienTryb('haslo')} className={link}>
            ← Wróć do logowania
          </button>
        )}
      </>
    );

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-steel-600 text-white shadow-lg shadow-steel-600/20">
            <LayoutDashboard className="w-6 h-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Panel {site.name}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{stan && !stan.brakUstawien.length ? tytul[tryb] : 'Zaloguj się, żeby zarządzać stroną.'}</p>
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
              <p>
                W Vercelu (Settings → Environment Variables) brakuje: <b>{stan.brakUstawien.join(', ')}</b>. Dodaj je, zrób Redeploy i odśwież tę stronę.
              </p>
            </div>
          )}
          {stan && !stan.brakUstawien.length && tresc}
        </section>
      </div>
    </div>
  );
}
