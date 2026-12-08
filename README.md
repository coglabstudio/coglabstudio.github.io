# coglabstudio.github.io

Studio-Seite von **Project Poppy Games** unter https://coglabstudio.github.io/ (GitHub Pages, Branch `main`, Stammordner).

„Coglabstudio“ ist nur der Kontoname. Name, Kontaktdaten, Farben und Schrift kommen aus den Markenregeln des Studios.

## Inhalt

| Datei | Zweck |
|---|---|
| `index.html` | Startseite: Studio-Vorstellung, Spiele, Kanäle, Kontakt |
| `assets/css/site.css` | Gestaltung nach den Markenregeln (dunkle Fassung) |
| `assets/fonts/fredoka/` | Schrift Fredoka 600 und 700 (Latin) aus `@fontsource/fredoka` 5.3.0, mit Lizenz `OFL.txt` |
| `assets/img/` | Bildmarke (SVG), App-Icon und Logo für Vorschaubilder |
| `favicon.ico` | Symbol für den Browser-Tab, aus dem App-Icon |
| `app-ads.txt` | Verkäuferangabe für AdMob, genau eine Zeile |
| `.nojekyll` | GitHub Pages liefert die Dateien unverändert aus |

## Regeln

- Nie einen Ordner mit dem Namen eines Spiel-Repos anlegen (zum Beispiel `flowlogic`). GitHub liefert unter diesem Pfad immer die Seite des Spiel-Repos aus.
- Adressen unter `/flowlogic/` nie ändern oder umleiten. Auch keine `404.html` anlegen, solange nicht geklärt ist, wie sie sich auf die Spielseiten auswirkt.
- Schrift nur Fredoka 600 und 700 wie in den Markenregeln, auch für Fließtext. Nur lokale Schriften. Keine fremden Skripte, Videos, Cookies oder Einbindungen von Google Fonts.
- Gestaltung „Nachtbühne“ (Marvins Wahl vom 08.12.2026). Farben nur aus der Farbtabelle der Markenregeln, Transparenz und Verläufe nur zwischen diesen Farben. Bewegung nur per CSS, kein JavaScript. Alle Bewegungen sind bei „weniger Bewegung“ im Gerät aus und lassen sich mit dem Schalter „Bewegung anhalten“ stoppen.
- Die Fußzeile verlinkt Impressum und Datenschutz unter `/flowlogic/`, bis das Studio eigene Rechtsseiten hat.
- Kein Repo in eine GitHub-Organisation übertragen. GitHub leitet Pages-Adressen dabei nicht weiter.
- Änderungen nur als Pull Request.
