# coglabstudio.github.io

Studio-Seite von **Project Poppy Games** unter https://www.projectpoppygames.de/ (GitHub Pages, Branch `main`, Stammordner, eigene Domain über die Datei `CNAME`).

„Coglabstudio“ ist nur der Kontoname. Name, Kontaktdaten, Farben und Schrift kommen aus den Markenregeln des Studios.

## Inhalt

| Datei | Zweck |
|---|---|
| `index.html` | Startseite: Studio-Vorstellung, Spiele, Kanäle, Kontakt |
| `assets/css/site.css` | Gestaltung „Blütenflug“ nach den Markenregeln (dunkle Fassung) |
| `assets/js/bluete.js` | Eigenes Skript für die Bewegung beim Scrollen (wandernde Mohnblüte). Lädt nichts nach, setzt keine Cookies, speichert nichts |
| `assets/fonts/fredoka/` | Schrift Fredoka 600 und 700 (Latin) aus `@fontsource/fredoka` 5.3.0, mit Lizenz `OFL.txt` |
| `assets/img/` | Bildmarke (SVG), App-Icon und Logo für Vorschaubilder, Bilder aus FlowLogic (`spiel-*.png`, geliefert vom Spielprojekt) |
| `favicon.ico` | Symbol für den Browser-Tab, aus dem App-Icon |
| `app-ads.txt` | Verkäuferangabe für AdMob, genau eine Zeile |
| `CNAME` | Eigene Domain `www.projectpoppygames.de`. Nie löschen oder ändern, sonst sind alle Adressen unter der Domain weg, auch die der Spielseiten |
| `.nojekyll` | GitHub Pages liefert die Dateien unverändert aus |

## Regeln

- Nie einen Ordner mit dem Namen eines Spiel-Repos anlegen (zum Beispiel `flowlogic`). GitHub liefert unter diesem Pfad immer die Seite des Spiel-Repos aus.
- Adressen unter `/flowlogic/` nie ändern oder umleiten. Auch keine `404.html` anlegen, solange nicht geklärt ist, wie sie sich auf die Spielseiten auswirkt.
- Schrift nur Fredoka 600 und 700 wie in den Markenregeln, auch für Fließtext. Nur lokale Schriften. Keine fremden Skripte, Videos, Cookies oder Einbindungen von Google Fonts. Eigene Skripte nur als Datei unter `assets/js/`.
- Farben nur aus der Farbtabelle der Markenregeln, Transparenz und Verläufe nur zwischen diesen Farben. Bilder aus den Spielen bleiben, wie das Spielprojekt sie liefert (nur verkleinert oder zugeschnitten).
- Bewegung: Die Mohnblüte wandert beim Scrollen von Platz zu Platz (Elemente `.bluete-platz`). Das Steuerkreuz in der Blütenmitte dreht nie mit und steht immer als „+“. Ohne Skript, bei „weniger Bewegung“ im Gerät und mit dem Schalter „Bewegung anhalten“ steht alles still.
- Die Fußzeile verlinkt Impressum und Datenschutz unter `/flowlogic/`, bis das Studio eigene Rechtsseiten hat.
- Kein Repo in eine GitHub-Organisation übertragen. GitHub leitet Pages-Adressen dabei nicht weiter.
- Änderungen nur als Pull Request.
