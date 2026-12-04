# FATFCK

Prywatna aplikacja na iPhone'a do chudnięcia. Brutalnie, po polsku.

Wersja webowa (PWA): bez Maca, bez App Store. Dane zostają tylko na telefonie (localStorage).

## Funkcje

- Ważenie, wykres (waga, średnia 7 dni, cel), historia.
- Statystyki: od startu, do celu, tempo kg/tydzień (regresja z 14 dni), BMI.
- Ochrzan zależny od sytuacji: przytycie, brak ważenia, przekroczony limit kcal.
- Bezpieczniki: ostrzega przy zbyt szybkim chudnięciu (> 1,5 kg/tydz.) i zbyt niskich kaloriach (< 1200 kcal).
- Kalorie z Yazio przez Apple Health i Skróty iOS (Yazio nie ma publicznego API).
- Przypomnienia przez Automatyzacje w Skrótach, losowe teksty z `roasts/*.txt`.
- Kopia danych: eksport i import JSON.

## Instalacja na iPhonie

1. Otwórz adres aplikacji w Safari.
2. Udostępnij → **Do ekranu początkowego**.
3. Uruchamiaj z ikony. Instrukcje Skrótów są w zakładce **Skróty**.

## Hosting

Workflow `.github/workflows/pages.yml` publikuje repo na GitHub Pages przy każdym pushu na `main`.
GitHub Pages z prywatnego repo wymaga planu GitHub Pro.

## Zmiany

Po zmianie plików aplikacji podbij `CACHE` w `sw.js` i `VERSION` w `app.js`.
Teksty przypomnień: `roasts/*.txt`, jedna linia = jeden tekst.
