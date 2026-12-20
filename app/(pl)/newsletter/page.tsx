import type { Metadata } from 'next';
import Okruszki from '@/components/Okruszki';
import KodStrony from '@/components/KodStrony';
import ZapisNewslettera from '@/components/ZapisNewslettera';
import StatusNewslettera from '@/components/StatusNewslettera';
import { newsletterWlaczony } from '@/lib/newsletter';

export const metadata: Metadata = {
  title: 'Newsletter motoryzacyjny – tydzień w motoryzacji co piątek',
  description: 'Co piątek krótki e-mail z najważniejszymi wiadomościami motoryzacyjnymi: premiery, akcje serwisowe, zmiany w przepisach i cenach paliw. Za darmo, wypisanie jednym kliknięciem.',
  alternates: { canonical: '/newsletter/' }
};

export default function NewsletterPage() {
  const wlaczony = process.env.NEXT_PUBLIC_STATYCZNA !== '1' && newsletterWlaczony();
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <Okruszki sciezka={[{ nazwa: 'Newsletter', adres: '/newsletter/' }]} />
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Newsletter: tydzień w motoryzacji</h1>
      <StatusNewslettera />
      <p className="text-slate-700 dark:text-slate-300">
        W każdy piątek rano wysyłamy jeden krótki e-mail z najważniejszymi wiadomościami z działu Aktualności: nowe modele i ceny, akcje serwisowe (wezwania do serwisu), komunikaty
        urzędów i zmiany w przepisach. Gdy w tygodniu nie ma nic nowego – nie piszemy. Bez reklam w treści i bez przekazywania adresów komukolwiek.
      </p>
      {wlaczony ? (
        <ZapisNewslettera zrodlo="strona-newslettera" />
      ) : (
        <p className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 p-4 text-sm">Zapisy ruszą wkrótce. Zajrzyj tu za kilka dni.</p>
      )}
      <KodStrony sciezka="/newsletter/" />
    </div>
  );
}
