# Langstrecke & Tourenwagen

Eine Seite im Design des iPhone-Widgets „Langstrecke“: Countdown zum nächsten Langstrecken- oder Tourenwagenrennen, die Strecke als Band in den Farben des Gastgeberlandes über Höhenlinien, Rennstunden je Monat, Zeitplan in deiner Zeitzone und eine Detailansicht mit Tag/Nacht an der Strecke.

**Serien:** FIA WEC, IMSA, ELMS, Asian Le Mans Series, GT World Challenge Europe Endurance, Intercontinental GT Challenge, Super Taikyu, DTM, BTCC, Supercars. 24H Series, NLS, TCR World Tour und TCR Europe kommen automatisch dazu, sobald es ihre Wikipedia-Saisonseite gibt.

## So aktualisiert sie sich

| Was | Wie oft | Wo |
| --- | --- | --- |
| Termine aller Serien | alle 3 Stunden | GitHub Action liest die Wikipedia-Saisonseiten (`scripts/update.mjs`) und schreibt `data/races.json` und `data/kalender.ics` |
| Streckenumrisse | bei neuen Strecken | dieselbe Action holt sie aus OpenStreetMap (`scripts/tracks.mjs`) nach `data/tracks.json` |
| Countdown | jede Sekunde | im Browser |
| Daten auf offener Seite | alle 10 Minuten und beim Zurückwechseln in den Tab | im Browser |

Geht eine Saisonseite kaputt oder liefert sie deutlich weniger Rennen als vorher, behält die Action für diese Serie den letzten guten Stand und schreibt das in die Fußzeile der Seite. Bricht die Gesamtzahl der Rennen um mehr als die Hälfte ein, schreibt sie gar nichts.

Der Kalender `data/kalender.ics` lässt sich abonnieren („Kalender abonnieren“ auf der Seite) und aktualisiert sich dann im eigenen Kalender mit.

## Einrichten (einmalig)

1. **Settings → Pages → Build and deployment → Source: „GitHub Actions“** wählen.
2. **Actions → „Rennkalender aktualisieren und veröffentlichen“ → Run workflow** einmal starten. Danach läuft er alle 3 Stunden von selbst und nach jedem Push auf `main`.

Die Seite liegt dann unter `https://<benutzer>.github.io/langstrecken-tracker/`.

GitHub pausiert zeitgesteuerte Workflows in Repositories ohne Aktivität nach 60 Tagen. Die Action committet neue Daten selbst; ruht der Kalender länger (Winterpause), reicht ein Klick auf „Enable workflow“.

## Startzeiten

Wikipedia nennt Termine, aber keine Uhrzeiten. Die Startzeiten stehen deshalb als Ortszeit pro Serie und Strecke in `scripts/series.mjs`, geschätzt nach früheren Ausgaben, und sind auf der Seite als „ca.“ markiert. Wer eine Zeit kennt, trägt sie dort unter `starts` ein.

## Lokal

```sh
npm test                                              # Parser, Zeitzonen, Updater, Strecken, Countdown
node scripts/update.mjs --fixtures test/fixtures      # ohne Netz, aus den gespeicherten Saisonseiten
node scripts/update.mjs                               # live aus Wikipedia
python3 -m http.server 8080                           # Seite unter http://localhost:8080
```

Keine Abhängigkeiten außer Node ≥ 20.

## Aufbau

```
index.html, assets/     die Seite (app.js: Darstellung, lib.js: Zeit, Countdown, Sonnenstand, Band)
data/races.json         alle Rennen (von der Action erzeugt)
data/tracks.json        Streckenumrisse, © OpenStreetMap-Mitwirkende (ODbL)
data/kalender.ics       Kalender-Abo
scripts/series.mjs      Serien, Wikipedia-Seiten, Startzeiten
scripts/circuits.mjs    Strecken: Ort, Zeitzone, Koordinaten, Länge, Landesfarben
scripts/wikitext.mjs    Kalendertabelle finden und lesen
scripts/build.mjs       Tabelle → Rennen
```

Wikimedia bittet automatisierte Abrufe um eine Kontaktangabe im User-Agent und drosselt anonyme Abrufe stärker. Unter **Settings → Secrets and variables → Actions → Variables** lässt sich dafür `WIKI_UA` setzen, z. B. `langstrecken-tracker/1.0 (https://github.com/<benutzer>/langstrecken-tracker)`. Ist Wikipedia einmal nicht erreichbar, bleibt der letzte Stand stehen und die Seite wird trotzdem veröffentlicht.

Termine: Wikipedia (CC BY-SA). Strecken: © OpenStreetMap-Mitwirkende (ODbL).
