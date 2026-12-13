# Pathfinder Session

Wtyczka do prowadzenia potyczek Pathfinder 2e w notatkach Obsidiana. Każdy przeciwnik ma osobny wiersz z AC, HP, inicjatywą i statusami.

## Instalacja

1. Skopiuj folder `dist/pathfinder-session` do `.obsidian/plugins/` w swoim vaultcie. Pliki `main.js`, `manifest.json` i `styles.css` mają się znaleźć bezpośrednio w `.obsidian/plugins/pathfinder-session/`. Na macOS ukryte foldery pokażesz w Finderze skrótem **⌘⇧.**.
2. W ustawieniach Obsidiana zezwól na wtyczki społeczności i włącz **Pathfinder Session**. Jeśli wtyczki nie widać na liście, uruchom Obsidiana ponownie.

## Pierwsza potyczka

1. W notatce sesji ustaw kursor w miejscu, w którym chcesz umieścić potyczkę. Otwórz paletę poleceń i wybierz **Pathfinder Session: Wstaw tabelę potyczki**.
2. W widoku czytania lub podglądzie na żywo kliknij **Dodaj przeciwnika** i wklej adres karty z Archives of Nethys, np. [Goblin Warrior](https://2e.aonprd.com/NPCs.aspx?ID=3024). Wtyczka przyjmuje linki do `Monsters.aspx` oraz `NPCs.aspx` w domenie `2e.aonprd.com`.
3. Zatwierdź import. Wiersz otrzyma nazwę, AC i pełne HP przeciwnika. Wtyczka raz rzuci k20 i doda modyfikator Percepcji. Możesz nadpisać wynik, np. jeśli przeciwnik rzucał na Skradanie. Gdy karta nie podaje Percepcji, uzupełnij inicjatywę ręcznie.
4. Podczas gry zmieniaj bieżące HP, wynik inicjatywy i statusy (np. `frightened 1`). Przycisk **±** obok HP pozwala wpisać zmianę, np. `-12` obrażeń lub `+5` leczenia; wartość pozostaje w zakresie od 0 do maksymalnego HP. Możesz dodać tę samą kartę kilka razy; każdy wiersz ma własne HP i statusy.

Potyczka zapisuje się w bloku `pf2-encounter` bezpośrednio w pliku Markdown. Po ponownym otwarciu notatki możesz prowadzić ją offline. Dostęp do sieci jest potrzebny podczas importu nowego przeciwnika.

## Budowanie ze źródeł

W katalogu projektu uruchom `npm run build` (Node.js 18 lub nowszy). Polecenie nie wymaga instalacji zależności. Po zmianach skopiuj pliki z `dist/pathfinder-session/` do folderu wtyczki i przeładuj ją w Obsidianie.
