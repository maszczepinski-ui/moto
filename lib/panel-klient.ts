// Zapytania panelu admina z przeglądarki. Logowanie trzyma ciasteczko (przeglądarka dołącza je sama),
// więc żaden token nie jest tu potrzebny. Nagłówek x-panel chroni przed podrobionymi formularzami z obcych stron.
import { upload } from '@vercel/blob/client';

export const panelFetch = (adres: string, init: RequestInit = {}) =>
  fetch(adres, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { 'x-panel': '1', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) } });

// Vercel przyjmuje w jednym zapytaniu ok. 4,5 MB – większe treści idą przez magazyn Vercel Blob
const LIMIT = 3.5 * 1024 * 1024;

/** Zapytanie do API GitHuba dla repozytorium strony – przez serwer, który dokłada token */
export async function githubPrzezPanel(sciezka: string, metoda: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: object) {
  const tresc = body ? JSON.stringify(body) : undefined;
  const [sama, zapytanie = ''] = sciezka.split('?');
  let r: Response;
  try {
    if (tresc && tresc.length > LIMIT) {
      const plik = await upload(`panel-wgrane/${Date.now()}.json`, new Blob([tresc], { type: 'application/json' }), {
        access: 'private',
        handleUploadUrl: '/api/panel/wgraj/',
        headers: { 'x-panel': '1' },
        multipart: true
      });
      r = await panelFetch('/api/panel/github-duzy/', { method: 'POST', body: JSON.stringify({ metoda, sciezka, plik: plik.url }) });
    } else {
      // adresy kończą się „/” (ustawienie strony), oprócz plików z kropką w nazwie, np. panel.json
      const bez = sama.replace(/\/$/, '');
      const ukosnik = /\.[^/]*$/.test(bez) ? '' : '/';
      r = await panelFetch(`/api/panel/github${bez}${ukosnik}${zapytanie ? `?${zapytanie}` : ''}`, { method: metoda, body: tresc });
    }
  } catch {
    throw new Error('Brak połączenia. Sprawdź internet i spróbuj ponownie.');
  }
  if (r.status === 401) {
    throw new Error('Sesja wygasła – zaloguj się ponownie.');
  }
  if (!r.ok) {
    const j = r.status === 502 || r.status === 503 ? await r.json().catch(() => null) : null;
    const opis = j?.blad ||
      r.status === 403
        ? 'Token w Vercelu nie ma potrzebnych uprawnień.'
        : r.status === 404
        ? 'Nie znaleziono pliku w repozytorium.'
        : r.status === 409
        ? 'Plik zmienił się w międzyczasie. Kliknij „Wczytaj ponownie” i powtórz zmianę.'
        : `Błąd GitHuba ${r.status}.`;
    const e = new Error(opis) as Error & { status?: number };
    e.status = r.status;
    throw e;
  }
  return r.status === 204 ? {} : r.json();
}
