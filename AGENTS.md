# Pathfinder Session

Wtyczka do Obsidiana dla prowadzących sesje Pathfinder 2e. W jednej notatce Markdown można prowadzić kilka tabel graczy i przeciwników oraz wspólną kolejkę tur. Stan sesji jest częścią notatki.

## Git i GitHub

Do pracy z repozytorium lokalnym i zdalnym używaj Git CLI (`git`). Nie korzystaj z integracji GitHub w Codexie. Do sprawdzania workflow i opublikowanych wydań używaj GitHub CLI (`gh`).

## Gdzie szukać kodu

- `src/main.js` — integracja z API Obsidiana, polecenia, tabele i okna dialogowe. Style są w `styles.css`.
- `src/encounter.js` — odczyt i lokalizowanie bloków `pf2-encounter`. Przy zmianach zapisu zachowaj zgodność ze starszymi notatkami. Zmieniaj tylko właściwy blok. Przy powtórzonym ID przerwij zapis.
- `src/tracker.js` — kolejność tur i rundy w obrębie notatki. Pomijaj nieaktywne tabele, wyłączonych przeciwników i postacie bez inicjatywy.
- `src/statuses.js` i `src/persistent-damage.js` — statusy i obrażenia trwałe.
- `src/aon.js` — import z Archives of Nethys. Wyszukiwanie i obsługa zapisanych potyczek działają offline. Nie wysyłaj zapytań wyszukiwarki ani treści notatek do serwisu. Indeks `src/creatures.js` odświeżaj przez `make update-index`.
- `src/i18n.js` i `src/messages.js` — teksty interfejsu. Dodawaj tłumaczenia PL i EN. Nazwy stworzeń i statusów podręcznikowych pozostają po angielsku.

## Praca nad zmianą

1. Sprawdź `git status -sb` i istniejące zmiany. Zachowaj niezwiązane prace użytkownika poza swoimi commitami.
2. Używaj Node.js 26 LTS lub nowszego i Make (CI używa najnowszej wersji 26.x). Pisz moduły CommonJS bezpośrednio w `src/`. Skrypt `scripts/build.mjs` łączy pliki JS z tego katalogu w jeden plik. API `obsidian` dostarcza aplikacja. Nie edytuj wyników w `dist/`.
3. Dla zmian zachowania dodaj testy w `tests/plugin.test.cjs` i zaktualizuj `README.md` oraz `README.pl.md`. Przy zmianach zapisu sprawdź też notatkę z kilkoma tabelami i tekstem między nimi.
4. Przy każdej zmianie uruchom `make check`, które obejmuje zarówno `make lint`, jak i testy. Do osobnej kontroli CSS użyj `make lint`. Popraw wszystkie błędy i ostrzeżenia Stylelint przed wydaniem. Jeśli linter nie może się uruchomić, wstrzymaj wydanie. Cel `make check` buduje wtyczkę, sprawdza składnię, ID i zgodność wersji oraz wykonuje testy z symulowanym API Obsidiana.
5. Przy zmianach UI sprawdź widok czytania i podgląd na żywo w testowym vaultcie, jeśli masz dostęp do Obsidiana. Po `make build` skopiuj `dist/pathfinder-session/` do `.obsidian/plugins/` i przeładuj wtyczkę. Sprawdź stan po ponownym otwarciu notatki.

## Historia zmian

Przy każdej istotnej zmianie uzupełnij po angielsku sekcję `## [Unreleased]` w `CHANGELOG.md` zgodnie z [Keep a Changelog 1.0.0](https://keepachangelog.com/en/1.0.0/). Opisz wpływ zmiany na użytkownika. Używaj tylko potrzebnych nagłówków trzeciego poziomu w kolejności `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.

Przed commitem wydania przenieś wpisy do sekcji `## [X.Y.Z] - YYYY-MM-DD` z datą wydania. Zachowaj pustą sekcję `Unreleased` na górze i wersje od najnowszej. Na końcu pliku dodaj link porównujący poprzedni tag z nowym i zaktualizuj link `Unreleased` do porównania nowego tagu z `HEAD`.

## Wydanie na prośbę użytkownika

**Uruchom `make release` dopiero po potwierdzeniu, że commit wydania jest na szczycie `origin/main`.** Ten cel Makefile wypycha tylko tag i sam nie sprawdza gałęzi zdalnej.

1. Dokończ wszystkie zmiany z bieżącego zakresu prac. Ustaw tę samą wersję `X.Y.Z` bez prefiksu `v` w `manifest.json` i `package.json`. Odśwież `package-lock.json` przez `npm install --package-lock-only`. W obu README zachowaj link do changeloga zamiast sekcji nowości. Przygotuj wpis w `CHANGELOG.md` zgodnie z sekcją „Historia zmian”.
2. Uruchom `make check`, popraw błędy i przejrzyj diff, w tym nowe pliki. Skomituj całość prac do wydania. Jeśli prace powstały na innej gałęzi, włącz je do `main` i przełącz się na `main`.
3. Sprawdź końcowy stan przez `make check` i `git status --short`. Wydawaj z czystego drzewa roboczego. Wypchnij commity i sprawdź aktualny stan zdalnej gałęzi w podanej kolejności.

   ```sh
   git push origin main &&
   git fetch origin main &&
   test "$(git branch --show-current)" = main &&
   test "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" &&
   make release
   ```

4. Jeśli push lub weryfikacja się nie powiedzie, wstrzymaj wydanie, uzgodnij zmiany z `origin/main` i powtórz kontrolę. Nie wymuszaj pusha ani nie przenoś istniejącego tagu.
5. `make release` ponownie uruchamia lint i testy, taguje HEAD i wypycha tag. Sprawdź wynik workflow `.github/workflows/release.yml` oraz publikację na GitHubie. Wydanie powinno zawierać wyłącznie `main.js`, `manifest.json` i `styles.css`. Sprawdź atestacje tych plików przez `gh attestation verify`. Podaj użytkownikowi link do wydania lub zgłoś, którego etapu nie udało się potwierdzić.
