# Pathfinder Session

[English](README.md) · **Polski** · [Historia zmian](CHANGELOG.md)

Prowadź potyczki Pathfinder 2e bezpośrednio w notatkach Obsidiana. Wyszukaj przeciwnika, zaimportuj jego statystyki z Archives of Nethys i śledź kolejność tur, HP oraz efekty na poszczególnych pionkach.

**Import nowej karty wymaga internetu.** Zobacz [Prywatność i połączenia sieciowe](#prywatność-i-połączenia-sieciowe).

## Dziennik sesji

1. W notatce sesji wybierz z palety **Pathfinder Session: Rozpocznij sesję**. Wtyczka zapamięta plik także po ponownym uruchomieniu. Możesz przeglądać inne dokumenty. Ponowne rozpoczęcie sesji w innym pliku zmieni miejsce zapisu.
2. Wybierz typ, wpisz treść i kliknij **Dodaj wydarzenie** lub naciśnij **Cmd/Ctrl+Enter**. Enter wstawia nowy wiersz. Możesz wpisywać linki `[[Karim]]`. Po zapisie typ wraca do **Wydarzenie**.
3. Polecenie **Otwórz scratchpad** przywraca panel i ustawia kursor w polu treści. Możesz przypisać mu skrót. **Zakończ sesję** odpina plik.

Wpisy trafiają na koniec sekcji `## Notatki` lub `## Notes`. Jeśli brakuje sekcji, wtyczka ją utworzy. Przy kilku takich nagłówkach zapis zostanie wstrzymany. Panel odczytuje pięć ostatnich wpisów bezpośrednio z pliku. Godzina pochodzi z lokalnego zegara w chwili dodania.

W trackerze wybierz **Rozpocznij walkę** po wpisaniu inicjatywy. Kolejka zacznie się od pierwszej tury rundy 1. Do czasu kliknięcia **Zakończ walkę** każdy wpis otrzyma kontekst bieżącej tury. Starsze trackery domyślnie mają wyłączone oznaczanie walki. Odpięcie sesji zachowuje stan trackera.

```markdown
## Notatki

- `18:47` **Decyzja** — Drużyna zaufała [[Karim]].
- `19:30` **Walka** ⚔️ `R3 · Valeros` — Zniszczył podporę mostu.
```

## Instalacja i aktualizacja

1. Pobierz `main.js`, `manifest.json` i `styles.css` z [wydań na GitHubie](https://github.com/mustafmst/pathfinder-session-obsidian/releases). Jeśli budujesz ze źródeł, użyj folderu `dist/pathfinder-session/`.
2. Utwórz w swoim vaultcie folder `.obsidian/plugins/pathfinder-session/` i skopiuj do niego te trzy pliki. Na macOS ukryte foldery pokażesz w Finderze skrótem **⌘⇧.**.
3. W Obsidianie 1.5.0 lub nowszym zezwól na wtyczki społeczności i włącz **Pathfinder Session**. Jeśli wtyczki nie widać, uruchom Obsidiana ponownie.

Przy aktualizacji wyłącz wtyczkę, zastąp te trzy pliki i włącz ją ponownie.

## Pierwsza potyczka

Wtyczka korzysta z języka interfejsu Obsidiana. Obsługuje polski i angielski. Dla pozostałych języków wyświetla angielskie teksty. Nazwy stworzeń i statusów z podręcznika pozostają po angielsku.

1. Ustaw kursor w pustym wierszu notatki. Otwórz paletę poleceń i wybierz **Pathfinder Session: Wstaw tabelę potyczki**.
2. W widoku czytania lub podglądzie na żywo kliknij **Dodaj przeciwnika**.
3. Wpisz fragment angielskiej nazwy, np. `goblin`, i wybierz wynik. Lista pokazuje do 30 dopasowań wraz z poziomem, rodzajem karty i ewentualnym oznaczeniem Legacy. Możesz też wkleić link do karty, np. [Goblin Warrior](https://2e.aonprd.com/NPCs.aspx?ID=3024). Wtyczka obsługuje adresy `Monsters.aspx` i `NPCs.aspx` w domenie `2e.aonprd.com`.
4. Kliknij **Dodaj**. Wtyczka pobierze nazwę, AC, HP i modyfikator Percepcji. Przy dodawaniu rzuci k20 i doda modyfikator. Jeśli na karcie brakuje Percepcji, wpisz inicjatywę ręcznie.

## Prowadzenie walki

Tabela sortuje przeciwników malejąco według inicjatywy. Kliknięcie nazwy otwiera kartę źródłową.

| Kolumna | Obsługa |
| --- | --- |
| Token | Wpisz oznaczenie pionka, np. `czerwony 2`. |
| Inicjatywa | Wpisz nowy wynik, np. po rzucie na Skradanie. Tabela automatycznie zmieni kolejność. |
| AC | Odczytaj klasę pancerza z zaimportowanej karty. |
| HP | Wpisz bieżące HP lub użyj **±**. Zmiana `-12` zadaje 12 obrażeń, a `+5` leczy 5 HP. Wynik mieści się między zerem a maksymalnym HP. |
| Status | Wybierz status z listy albo dodaj własny. Możesz ustawić wartości, np. `Frightened 2`, i dodać kilka efektów przed kliknięciem **Zapisz**. |
| Obrażenia trwałe | Dodaj osobne wpisy z typem i wartością, np. `fire` i `1d6` oraz `bleed` i `3`. Zatwierdź listę przyciskiem **Zapisz**. |
| Przyciski kontrolne | **Dezaktywuj** pomija przeciwnika w kolejce tur. **Aktywuj** przywraca go z zachowaną inicjatywą. **Kopiuj** tworzy przeciwnika z pełnym HP, nowym rzutem inicjatywy, pustym tokenem i bez efektów. **Usuń** wymaga potwierdzenia. |

Efekty rozliczasz ręcznie. Przykładowo po rzucie za `1d6 fire` odejmij wynik przyciskiem **±**.

## Zapis i praca offline

Każda potyczka zapisuje się w osobnym bloku `pf2-encounter` w pliku Markdown. Po ponownym otwarciu notatki zachowasz bieżące HP, inicjatywę i efekty. Aby utworzyć kolejną tabelę w tej samej notatce, użyj polecenia wtyczki. Skopiowanie całego bloku powieli jego identyfikator i zablokuje zapis zmian.

Wyszukiwanie korzysta z lokalnego indeksu. Możesz prowadzić zapisaną potyczkę i kopiować przeciwników offline. Import nowej karty wymaga połączenia z Archives of Nethys.

## Prywatność i połączenia sieciowe

**Przy każdym zatwierdzonym imporcie stworzenia wtyczka wysyła jedno żądanie HTTPS GET.** Gdy wybierzesz wynik lub wkleisz prawidłowy link i klikniesz **Dodaj**, wtyczka pobierze kartę z Archives of Nethys. Lokalny indeks wyszukiwania nie zawiera AC, HP ani modyfikatora Percepcji potrzebnych do uzupełnienia tabeli.

Żądanie trafia pod adres `https://2e.aonprd.com/Monsters.aspx` lub `https://2e.aonprd.com/NPCs.aspx`. Wtyczka przesyła liczbowy identyfikator `ID` i poprawne wartości opcji `Elite`, `Weak`, `PWL` oraz `NoRedirect`, jeśli występują w linku. Pozostałe parametry usuwa przed wysłaniem żądania. Zobacz [kod importu](src/aon.js).

Wyszukiwanie, scratchpad, tracker tur i zapisane potyczki działają offline. Wtyczka nie wysyła żądań w tle, wyszukiwanych fraz, treści notatek ani danych sesji. Nie zbiera też telemetrii. Kliknięcie nazwy stworzenia otwiera jego kartę osobno w przeglądarce.

Tylko uruchamiane ręcznie polecenie deweloperskie `make update-index` pobiera indeks z `elasticsearch.aonprd.com`.

## Gracze i kolejność tur

Wybierz **Wstaw tabelę graczy**, a następnie **Dodaj gracza**. Imiona postaci i gracza, inicjatywę oraz modyfikator Percepcji edytujesz w tabeli. Statusy i obrażenia trwałe obsługujesz tak samo jak u przeciwników. Kliknij **Usuń** na końcu wiersza, aby usunąć wiersz.

Wybierz **Wstaw tracker tur** raz w każdej notatce. Kliknij **Dezaktywuj tabelę** obok **Dodaj przeciwnika**, aby wyszarzyć tabelę i wyłączyć ją z kolejki. Przycisk **Aktywuj tabelę** przywraca ją do kolejki. Wybór zapisuje się w notatce osobno dla każdej tabeli.

Tracker łączy wszystkie tabele graczy i aktywne tabele przeciwników z tej notatki. Pomija puste inicjatywy, a remisy rozstrzyga według kolejności tabel i dodawania postaci. Wyczyść inicjatywę, aby wyłączyć postać z kolejki. **Następna tura** po ostatniej postaci rozpoczyna nową rundę. **Poprzednia tura** cofa kolejkę, a **Od początku** wraca do pierwszej tury rundy 1. Numer rundy i bieżąca tura zapisują się w notatce.

Tracker pokazuje przy imieniu aktywnej postaci jej statusy i obrażenia trwałe. Pomija puste pola. Najedź kursorem na podkreślony status lub obrażenia trwałe w trackerze, aby zobaczyć skrót zasad. Kliknij efekt, aby otworzyć jego zasady w Archives of Nethys w przeglądarce. Własne statusy nie mają podpowiedzi ani linków.

## Budowanie ze źródeł

Do budowania wystarczy Node.js 26 LTS lub nowszy i Make. Tworzenie paczki wymaga także programu `zip`.

| Polecenie | Działanie |
| --- | --- |
| `make` lub `make build` | Buduje wtyczkę w `dist/pathfinder-session/`. Możesz też użyć `npm run build`. |
| `make lint` | Sprawdza `styles.css` regułami Stylelint Obsidiana dla Electrona 25 i nowszych. Przy pierwszym uruchomieniu npm pobiera narzędzia. Ostrzeżenia i błędy blokują wydanie. |
| `make test` | Buduje wtyczkę, sprawdza składnię, wersję i ID oraz wykonuje testy. |
| `make check` | Uruchamia `make lint`, buduje wtyczkę, sprawdza składnię, ID i zgodność wersji oraz uruchamia testy z symulowanym API Obsidiana. |
| `make package` | Wykonuje `make check` i tworzy `dist/pathfinder-session.zip`. |
| `make release` | Wykonuje `make check`, oznacza HEAD wersją z `manifest.json` i wypycha tag do `origin`. |
| `make update-index` | Pobiera aktualny indeks AoN do `src/creatures.js`. Uwzględnij zmiany indeksu w commicie. |
| `make clean` | Usuwa zbudowaną wtyczkę i ZIP. |

## Wydanie na GitHubie

Ustaw tę samą wersję w `manifest.json` i `package.json`. Odśwież `package-lock.json` poleceniem `npm install --package-lock-only`. Zacommituj zmiany wraz z workflow i wypchnij commit na GitHub. Następnie oznacz ten commit tagiem w formacie `X.Y.Z` bez prefiksu `v`.

```sh
make release
```

GitHub Actions sprawdza tag, wykonuje `npm ci` i `make check`, a następnie tworzy atestacje pochodzenia i publikuje tylko `main.js`, `manifest.json` i `styles.css`.

## Licencja i źródła

Kod wtyczki jest dostępny na [licencji MIT](LICENSE). Indeks nazw, poziomów, odnośników i oznaczeń Legacy pochodzi z [Archives of Nethys](https://2e.aonprd.com/Licenses.aspx). Licencja MIT nie obejmuje danych zewnętrznych. [Kontakt z autorem](https://github.com/mustafmst/pathfinder-session-obsidian/issues).

Pathfinder Session uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo’s Community Use Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. Pathfinder Session is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.
