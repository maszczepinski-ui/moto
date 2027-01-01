import fs from 'fs';
import path from 'path';
import { ImageResponse } from 'next/og';
import { mniejszyObraz } from '@/lib/mniejszy-obraz';
import { site } from '@/config/site';
import { TYPY, jestTypem, aktualnoscPoSlugu, opublikowaneAktualnosci, type TypAktualnosci } from '@/lib/aktualnosci';
import { formatDate } from '@/lib/format';

// Obrazek do udostępniania aktualności (Facebook, Messenger, X, Google Discover).
// Gdy wpis ma własne zdjęcie – zdjęcie w tle z tytułem; bez zdjęcia – jasna grafika (układ „Tablica”, 25.12.2026).
export const alt = 'Aktualności MotoRaport';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export const dynamicParams = false;

export function generateStaticParams() {
  return [...(Object.keys(TYPY) as TypAktualnosci[]).map((t) => ({ slug: t })), ...opublikowaneAktualnosci().map((a) => ({ slug: a.slug }))];
}

const KOLOR: Record<TypAktualnosci, string> = { wiadomosci: '#fb7185', 'akcje-serwisowe': '#fbbf24', komunikaty: '#38bdf8', premiery: '#a78bfa', 'jakie-auto': '#34d399' };

function zdjecieBase64(adres: string): string {
  try {
    const plik = path.join(process.cwd(), 'public', adres.replace(/^\//, ''));
    return `data:image/jpeg;base64,${fs.readFileSync(plik).toString('base64')}`;
  } catch {
    return '';
  }
}

export default async function Obrazek({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = jestTypem(slug) ? undefined : aktualnoscPoSlugu(slug);
  const typ: TypAktualnosci = a ? a.typ : jestTypem(slug) ? slug : 'komunikaty';
  const kolor = KOLOR[typ];
  const tytul = a ? a.tytul : TYPY[typ].nazwa;
  const tlo = a?.zdjecie ? zdjecieBase64(a.zdjecie.duze) : '';
  // bez zdjęcia: jasne tło, granatowy tytuł, pomarańczowy pasek na dole
  const jasny = !tlo;
  return mniejszyObraz(new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: jasny ? '#f6f7f9' : 'linear-gradient(135deg, #0f172a 0%, #020617 60%, #1e293b 100%)', color: jasny ? '#1c3d5c' : 'white' }}>
        {jasny && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 14, display: 'flex', background: '#ea580c' }} />}
        {tlo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tlo} alt="" width={1200} height={630} style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630, objectFit: 'cover' }} />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            background: tlo ? 'linear-gradient(180deg, rgba(2,6,23,0.15) 0%, rgba(2,6,23,0.55) 45%, rgba(2,6,23,0.92) 100%)' : 'transparent'
          }}
        />
        <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 80px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', padding: '8px 18px', borderRadius: 999, background: kolor, color: '#0f172a', fontSize: 24, fontWeight: 800, letterSpacing: 2 }}>{TYPY[typ].krotko.toUpperCase()}</div>
            {a && <div style={{ fontSize: 24, color: jasny ? '#475569' : '#e2e8f0' }}>{formatDate(a.data)}</div>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: tytul.length > 60 ? 58 : 68, fontWeight: 800, lineHeight: 1.08, maxWidth: 1040 }}>{tytul}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 36, fontSize: 26, color: jasny ? '#475569' : '#cbd5e1' }}>
              <div style={{ fontWeight: 700, color: jasny ? '#1c3d5c' : 'white' }}>{site.name}</div>
              <div>{`${site.url.replace('https://', '')}/aktualnosci`}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size
  ), 'zdjecie');
}
