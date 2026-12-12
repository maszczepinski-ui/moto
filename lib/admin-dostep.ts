// Sprawdzanie, czy zapytanie do API przyszło z panelu admina.
// Panel nie wysyła już tokenu – admin jest zalogowany ciasteczkiem sesji (e-mail + hasło + kod z aplikacji Authenticator), patrz lib/panel-sesja.ts.
import { zalogowany } from '@/lib/panel-sesja';

export const toAdmin = (req: Request) => zalogowany(req);

export const BRAK_DOSTEPU = 'Brak dostępu – zaloguj się w panelu admina.';
