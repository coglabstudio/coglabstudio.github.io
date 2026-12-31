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
| `google0bef067793634695.html` | Nachweis für die Google Search Console. Nie löschen oder ändern, sonst verliert das Studio dort den Zugriff |
| `CNAME` | Eigene Domain `www.projectpoppygames.de`. Nie löschen oder ändern, sonst sind alle Adressen unter der Domain weg, auch die der Spielseiten |
| `.nojekyll` | GitHub Pages liefert die Dateien unverändert aus |

## Regeln

- Nie einen Ordner mit dem Namen eines Spiel-Repos anlegen (zum Beispiel `flowlogic`). GitHub liefert unter diesem Pfad immer die Seite des Spiel-Repos aus.
- Adressen unter `/flowlogic/` nie ändern oder umleiten. Auch keine `404.html` anlegen, solange nicht geklärt ist, wie sie sich auf die Spielseiten auswirkt.
- Schrift nur Fredoka 600 und 700 wie in den Markenregeln, auch für Fließtext. Nur lokale Schriften. Keine fremden Skripte, Videos, Cookies oder Einbindungen von Google Fonts. Eigene Skripte nur als Datei unter `assets/js/`.
- Farben nur aus der Farbtabelle der Markenregeln, Transparenz und Verläufe nur zwischen diesen Farben. Bilder aus den Spielen bleiben, wie das Spielprojekt sie liefert (nur verkleinert oder zugeschnitten).
- Bewegung: Die Mohnblüte wandert beim Scrollen von Platz zu Platz (Elemente `.bluete-platz`). Das Steuerkreuz in der Blütenmitte dreht nie mit und steht immer als „+“. Ohne Skript, bei „weniger Bewegung“ im Gerät und mit dem Schalter „Bewegung anhalten“ steht alles still.
- Bewegungen beim Scrollen übergibt `bluete.js` dem Browser als Scroll-Zeitleiste (`ScrollTimeline`), damit sie im Takt des Scrollens laufen. Neue Bewegungen genauso einbauen und nicht per Skript bei jedem Bild nachsetzen, sonst ruckeln sie mit Touchpad oder Finger. Browser ohne Scroll-Zeitleiste bewegen alles von selbst Bild für Bild.
- Die Fußzeile verlinkt Impressum und Datenschutz unter `/flowlogic/`, bis das Studio eigene Rechtsseiten hat.
- Kein Repo in eine GitHub-Organisation übertragen. GitHub leitet Pages-Adressen dabei nicht weiter.
- Änderungen nur als Pull Request.
- Nach jeder Änderung an `assets/css/site.css` oder `assets/js/bluete.js` die Angabe `?v=…` an beiden Links in `index.html` auf das Datum der Änderung setzen (zum Beispiel `?v=2026-12-24`, am selben Tag mit Zusatz `-2`). GitHub Pages lässt Browser diese Dateien 10 Minuten lang zwischenspeichern. Ohne neue Angabe kombinieren Browser in dieser Zeit die neue Seite mit der alten Gestaltung, und die Seite sieht kaputt aus. Geänderte Bilder oder Schriften unter neuem Dateinamen ablegen.
