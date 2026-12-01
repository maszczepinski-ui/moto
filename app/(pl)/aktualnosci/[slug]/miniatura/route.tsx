import Obrazek, { generateStaticParams as parametry } from '../opengraph-image';

// Stały adres miniaturki newsa: /aktualnosci/<slug>/miniatura/
// (obrazek z opengraph-image ma w adresie zmienną końcówkę, więc do kafelków i danych dla Google używamy tego adresu)
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = parametry;

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  return Obrazek({ params });
}
