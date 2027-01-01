#!/usr/bin/env bash
# Vercel uruchamia to przed budowaniem (vercel.json → ignoreCommand). Kod 0 = pomiń, kod 1 = buduj.
# Każda zbudowana wersja zajmuje ok. 3 GB, za które Vercel nalicza opłatę, więc nie budujemy wersji, które nic nie zmieniają na stronie.
# Gdy czegokolwiek nie da się sprawdzić, budujemy.
set -u
buduj() { echo "Buduję: $1"; exit 1; }
pomin() { echo "Pomijam: $1"; exit 0; }

[ "${VERCEL_GIT_COMMIT_REF:-}" = "main" ] || buduj "to nie jest gałąź main"

# 1. News czeka na zdjęcie. Automat „Zdjęcia newsów” zapisze je za chwilę i tamta zmiana zbuduje stronę od razu ze zdjęciem.
#    Gdyby zdjęcia nie udało się pobrać, news pojawi się przy następnej publikacji, najpóźniej z codziennymi cenami opon.
OSTATNIA=$(git diff --name-only HEAD^ HEAD 2>/dev/null) || buduj "brak poprzedniej zmiany do porównania"
if [ -n "$OSTATNIA" ] && ! grep -qv '^data/aktualnosci/' <<<"$OSTATNIA"; then
  while IFS= read -r plik; do
    [ -f "$plik" ] && grep -q '"zdjecieDoPobrania"' "$plik" && pomin "news czeka na zdjęcie ($plik)"
  done <<<"$OSTATNIA"
fi

# 2. Od ostatniej opublikowanej wersji zmieniły się tylko pliki, których strona nie używa.
OD="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$OD" ] || buduj "nie znam ostatniej opublikowanej wersji"
ZMIANY=$(git diff --name-only "$OD" HEAD 2>/dev/null) || buduj "ostatniej opublikowanej wersji nie ma w pobranej historii"
[ -n "$ZMIANY" ] || buduj "przebudowa na żądanie"
grep -qvE '^(data/aktualnosci/_raport\.json|\.github/.*|README\.md|AGENTS\.md)$' <<<"$ZMIANY" || pomin "zmienił się tylko raport albo ustawienia automatów"
buduj "są zmiany widoczne na stronie"
