/** @type {import('next').NextConfig} */
// STATYCZNA=1 → strona jako same pliki HTML (folder „out”) do wgrania na zwykły hosting, np. cyber_Folks.
// Robi to polecenie:  npm run build:statyczna   (albo automat .github/workflows/publikuj-ftp.yml)
// Na zwykłym hostingu te same nagłówki bezpieczeństwa ustawia plik hosting/.htaccess.

const statyczna = process.env.STATYCZNA === '1';
const dev = process.env.NODE_ENV !== 'production';

// Nagłówki bezpieczeństwa dla całej strony. Nie blokujemy skryptów z zewnątrz (reklamy, statystyki, kody wklejane w panelu),
// ale zabraniamy osadzania strony w cudzych ramkach, wtyczek typu Flash, podmiany adresu bazowego i wysyłania formularzy na obce strony.
const NAGLOWKI = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests" }
];

// Panel admina: obowiązują dużo ostrzejsze zasady – strona może łączyć się tylko z sobą (GitHub idzie przez serwer strony)
// i z magazynem Vercel Blob (wgrywanie dużych filmów),
// a skrypty z zewnątrz (reklamy, statystyki, kody z panelu) nie mogą niczego wysłać na obce serwery.
const CSP_ADMIN = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://raw.githubusercontent.com",
  "font-src 'self' data:",
  // odsłuch lektora z ElevenLabs w zakładce Social (nagranie przychodzi jako data:)
  "media-src 'self' data: blob:",
  `connect-src 'self' https://vercel.com https://*.blob.vercel-storage.com${dev ? ' ws:' : ''}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ');

const nextConfig = {
  // chwila zbudowania strony – automat porównuje ją z datą ostatniego zgłoszenia mapy strony w Google Search Console
  env: { CZAS_BUDOWY: new Date().toISOString() },
  ...(statyczna ? { output: 'export' } : {}),
  images: {
    unoptimized: true
  },
  trailingSlash: true,
  poweredByHeader: false,
  // sharp zmniejsza obrazki tylko podczas budowania (lib/mniejszy-obraz.ts), więc nie dokładamy go do funkcji na serwerze
  outputFileTracingExcludes: { '/**': ['node_modules/sharp/**', 'node_modules/@img/**'] },
  // Strona ma kilka układów głównych (polski oraz /uk/ i /en/), więc wspólna strona 404 jest w app/global-not-found.tsx
  experimental: { globalNotFound: true },
  ...(statyczna
    ? {}
    : {
        async headers() {
          return [
            { source: '/:path*', headers: NAGLOWKI },
            {
              source: '/admin/:path*',
              headers: [
                { key: 'Content-Security-Policy', value: CSP_ADMIN },
                { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
                { key: 'Cache-Control', value: 'no-store' }
              ]
            }
          ];
        }
      })
};

export default nextConfig;
