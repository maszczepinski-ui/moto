import AdSlot from '@/components/AdSlot';
import { panelDane, pokazModul } from '@/lib/panel';

// Reklama AdSense poza kartami modeli: strona główna, poradniki i aktualności.
// Numery bloków wpisujesz w panelu admina (Reklamy Google AdSense). Puste pole = w tym miejscu nie ma reklamy.

export type MiejsceReklamy = 'slotGlowna' | 'slotArtykul' | 'slotArtykulDol';

export default function ReklamaStrony({ miejsce, strona, className = '' }: { miejsce: MiejsceReklamy; strona: string; className?: string }) {
  const a = panelDane.moduly?.adsense;
  const slot = (a?.[miejsce] || '').trim();
  if (!a || !slot || !pokazModul('adsense', { slug: strona, marka: '', model: '' })) return null;
  return <AdSlot klient={a.klient.trim()} slot={slot} className={className} />;
}
