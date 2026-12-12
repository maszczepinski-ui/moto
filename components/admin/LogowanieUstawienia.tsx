'use client';
// Zakładka „Logowanie”: zmiana hasła, nowy telefon z aplikacją Authenticator, nowe kody zapasowe, wylogowanie wszędzie.
import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Smartphone, LifeBuoy, LogOut, ShieldCheck } from 'lucide-react';
import { karta, przyciskG, przyciskD } from '@/components/admin/wspolne';
import { panelFetch } from '@/lib/panel-klient';
import { PoleHasla, PoleKodu, KodQr, KodyZapasowe } from '@/components/admin/Logowanie';

type Otwarte = null | 'haslo' | 'telefon' | 'zapasowe';

async function wyslij(body: object) {
  const r = await panelFetch('/api/panel/konto/', { method: 'POST', body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.blad || `Błąd ${r.status}`);
  return j;
}

export default function LogowanieUstawienia({ onWylogowano }: { onWylogowano: () => void }) {
  const [info, setInfo] = useState<{ zapasowe: number; zmieniono?: string } | null>(null);
  const [otwarte, setOtwarte] = useState<Otwarte>(null);
  const [obecne, setObecne] = useState('');
  const [nowe, setNowe] = useState('');
  const [nowe2, setNowe2] = useState('');
  const [kod, setKod] = useState('');
  const [qr, setQr] = useState<{ id: string; qr: string; sekret: string } | null>(null);
  const [kody, setKody] = useState<string[] | null>(null);
  const [kom, setKom] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [praca, setPraca] = useState(false);

  const wczytaj = useCallback(async () => {
    const r = await panelFetch('/api/panel/konto/');
    if (r.ok) setInfo(await r.json());
  }, []);
  useEffect(() => {
    wczytaj();
  }, [wczytaj]);

  function otworz(o: Otwarte) {
    setOtwarte(o === otwarte ? null : o);
    setObecne('');
    setNowe('');
    setNowe2('');
    setKod('');
    setQr(null);
    setKom(null);
  }

  async function akcja(f: () => Promise<string | void>) {
    setPraca(true);
    setKom(null);
    try {
      const ok = await f();
      if (ok) {
        setKom({ ok: true, tekst: ok });
        setObecne('');
        setNowe('');
        setNowe2('');
        setKod('');
      }
      wczytaj();
    } catch (e) {
      setKom({ ok: false, tekst: (e as Error).message });
    } finally {
      setPraca(false);
    }
  }

  async function wylogujWszedzie() {
    if (!confirm('Wylogować panel na wszystkich urządzeniach (także tym)?')) return;
    await panelFetch('/api/panel/sesja/?wszystkie=1', { method: 'DELETE' });
    onWylogowano();
  }

  const naglowek = (o: Otwarte, ikona: React.ReactNode, tytul: string, opis: string) => (
    <button type="button" onClick={() => otworz(o)} className="w-full text-left flex items-start gap-3">
      <span className="mt-0.5">{ikona}</span>
      <span className="flex-1">
        <span className="block font-bold">{tytul}</span>
        <span className="block text-sm text-slate-500">{opis}</span>
      </span>
      <span className="text-sm font-semibold text-steel-700 dark:text-steel-300">{otwarte === o ? 'Zamknij' : 'Otwórz'}</span>
    </button>
  );
  const komunikat = kom && <p className={`text-sm ${kom.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{kom.tekst}</p>;

  return (
    <div className="space-y-4">
      <section className={karta}>
        {naglowek('haslo', <KeyRound className="w-5 h-5" />, 'Zmień hasło', info?.zmieniono ? `Ostatnia zmiana: ${new Date(info.zmieniono).toLocaleDateString('pl-PL')}` : 'Hasło do panelu')}
        {otwarte === 'haslo' && (
          <div className="space-y-3 pt-2">
            <PoleHasla id="u-obecne" label="Obecne hasło" value={obecne} onChange={setObecne} />
            <PoleHasla id="u-nowe" label="Nowe hasło (min. 12 znaków)" value={nowe} onChange={setNowe} nowe />
            <PoleHasla id="u-nowe2" label="Powtórz nowe hasło" value={nowe2} onChange={setNowe2} nowe />
            <PoleKodu id="u-kod-h" value={kod} onChange={setKod} />
            <button
              type="button"
              disabled={praca || !obecne || !nowe || kod.length < 6}
              className={przyciskG}
              onClick={() =>
                akcja(async () => {
                  if (nowe !== nowe2) throw new Error('Nowe hasła nie są takie same.');
                  await wyslij({ akcja: 'haslo', obecne, nowe, kod });
                  return 'Hasło zmienione.';
                })
              }
            >
              Zapisz nowe hasło
            </button>
            {komunikat}
          </div>
        )}
      </section>

      <section className={karta}>
        {naglowek('telefon', <Smartphone className="w-5 h-5" />, 'Nowy telefon', 'Połącz aplikację Authenticator na nowym telefonie. Stary telefon przestanie działać.')}
        {otwarte === 'telefon' && (
          <div className="space-y-3 pt-2">
            {!qr ? (
              <>
                <PoleHasla id="u-obecne-t" label="Obecne hasło" value={obecne} onChange={setObecne} />
                <button
                  type="button"
                  disabled={praca || !obecne}
                  className={przyciskG}
                  onClick={() =>
                    akcja(async () => {
                      setQr(await wyslij({ akcja: 'authenticator', obecne }));
                      setObecne('');
                    })
                  }
                >
                  Pokaż kod QR
                </button>
              </>
            ) : (
              <>
                <KodQr qr={qr.qr} sekret={qr.sekret} />
                <PoleKodu id="u-kod-t" label="Wpisz 6 cyfr z nowo dodanego konta" zapasowy={false} value={kod} onChange={setKod} />
                <button
                  type="button"
                  disabled={praca || kod.length !== 6}
                  className={przyciskG}
                  onClick={() =>
                    akcja(async () => {
                      await wyslij({ akcja: 'authenticator-potwierdz', id: qr.id, kod });
                      setQr(null);
                      return 'Gotowe – od teraz kody bierzesz z nowego telefonu. W starej aplikacji możesz usunąć wpis „MotoRaport”.';
                    })
                  }
                >
                  Potwierdź
                </button>
              </>
            )}
            {komunikat}
          </div>
        )}
      </section>

      <section className={karta}>
        {naglowek('zapasowe', <LifeBuoy className="w-5 h-5" />, 'Kody zapasowe', info ? `Zostało nieużytych: ${info.zapasowe} z 10` : 'Na wypadek zgubienia telefonu')}
        {otwarte === 'zapasowe' && (
          <div className="space-y-3 pt-2">
            {kody ? (
              <KodyZapasowe
                kody={kody}
                onDalej={() => {
                  setKody(null);
                  setOtwarte(null);
                }}
              />
            ) : (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300">Dostaniesz 10 nowych kodów. Stare przestaną działać.</p>
                <PoleHasla id="u-obecne-z" label="Obecne hasło" value={obecne} onChange={setObecne} />
                <PoleKodu id="u-kod-z" value={kod} onChange={setKod} zapasowy={false} />
                <button
                  type="button"
                  disabled={praca || !obecne || kod.length !== 6}
                  className={przyciskG}
                  onClick={() =>
                    akcja(async () => {
                      const j = await wyslij({ akcja: 'zapasowe', obecne, kod });
                      setKody(j.kody);
                    })
                  }
                >
                  Utwórz nowe kody
                </button>
                {komunikat}
              </>
            )}
          </div>
        )}
      </section>

      <section className={karta}>
        <h2 className="text-lg font-bold flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" /> Bezpieczeństwo
        </h2>
        <ul className="text-sm text-slate-600 dark:text-slate-300 list-disc pl-5 space-y-1">
          <li>Logowanie: e-mail + hasło + kod z aplikacji Authenticator.</li>
          <li>Urządzenie pamięta logowanie przez 30 dni.</li>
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
