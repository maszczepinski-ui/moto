// Tytuły i opisy do Google poprawione ręcznie w panelu (SEO → „Strony do poprawy”).
// Plik data/seo-tytuly.json: { "/adres/strony/": { "tytul": "…", "opis": "…" } }.
// Wpis z panelu ma pierwszeństwo przed tytułem wyliczonym automatycznie.
import dane from '@/data/seo-tytuly.json';

export type NadpisanieSeo = { tytul?: string; opis?: string; zmieniono?: string };

const wpisy = dane as Record<string, NadpisanieSeo>;

/** Zwraca poprawiony tytuł/opis dla adresu (np. "/marki/volkswagen/golf/") albo pusty obiekt */
export function seoZPanelu(adres: string): NadpisanieSeo {
  const a = adres.endsWith('/') ? adres : `${adres}/`;
  const w = wpisy[a];
  return {
    ...(w?.tytul?.trim() ? { tytul: w.tytul.trim() } : {}),
    ...(w?.opis?.trim() ? { opis: w.opis.trim() } : {})
  };
}
