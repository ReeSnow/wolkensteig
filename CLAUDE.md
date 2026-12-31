# Wolkensteig: Anleitung für Claude

Cosy Erkundungsspiel im Browser. Hauptstadt: Sindaril. Die Auftraggeberschaft schreibt Deutsch; Antworten und alle Texte im Spiel auf Deutsch mit «ss» statt Eszett und mit «Guillemets».

## So läuft die Arbeit
- Wünsche kommen im Chat oder als **Notizen im Spiel**. Beides direkt aus der Datenbank des Artefakts lesen, eine Exportdatei ist nicht nötig.
- Artefakt «Sindaril»: Kennung `0fa80f2c-d25c-48e5-8f3a-2604569ec2a6`. GitHub: `ReeSnow/wolkensteig`, Zweig `main`, spielbar unter https://reesnow.github.io/wolkensteig/.
- Nach jeder Änderung: prüfen, committen, pushen **und** das Artefakt aktualisieren. In Antworten «aktualisiert» sagen, nicht «veröffentlicht», und den Link nicht wiederholen.
- Danach umgesetzte Notizen als erledigt markieren. Kurz berichten, was neu ist und wo man es findet; Annahmen und offene Fragen nennen.
- Bei grossen Gestaltungsfragen zuerst nummerierte Vorschläge zeigen, sonst selbst entscheiden.

### Datenbank des Artefakts (db_list, mit `as_file`)
- `notizen`: ein Dokument je Notiz: `nr`, `text`, `kat`, `erledigt`, `ziel` (Name, `schluessel` wie `haus@-60,44,102`, `pos`), `ansicht` (Standort und Blick beim Schreiben). **Nummern kommen doppelt vor** (45 bis 48 gibt es alt erledigt und neu offen), darum immer nach `id` gehen. Erledigt markieren: `db_write` mit `op: update`, `ifVersion`, `{erledigt: true}`.
- `gestaltung/aktuell`: `json` enthält den ganzen Gestaltungsstand als Text (Figuren `leute`, Gespräche `rollen`, Räume `raeume`, Türen, Farben …). Nie überschreiben, das ist die Arbeit der Auftraggeberschaft.
- `gestaltung/abenteuer`: Spielstand des Abenteuers. Nur lesen.
- Figuren haben ein Feld `notiz` mit Angaben zu Wesen und Dialogwünschen.

### Stand auf GitHub übernehmen
`BASIS` in `src/gestaltung.js` (eine Zeile) = Stand aus `gestaltung/aktuell` ohne `spiel, stand, zeit, notes, export`.

### Artefakt aktualisieren
`get_artifact` (Version holen, muss die eigene letzte sein) → `list_files` → `publish_files` mit `base_version` und den geänderten Dateien, `as` = Pfad im Projekt. Neue Dateien mitgeben. `CLAUDE.md`, `README.md`, `pruefung/` und `entwuerfe/` gehören nicht ins Artefakt.

## Technik
Three.js r170 in `vendor/`, reine ES-Module, kein Build. Die erste Zeile jeder Datei in `src/` sagt, wofür sie da ist: `head -1 src/*.js`.

Zeilen sind lang und dicht. Mit `grep -n … | cut -c1-300` suchen statt ganze Dateien lesen; mit kleinen Python-Ersetzungen ändern, die abbrechen, wenn die Stelle fehlt; danach `node --check`.

**Wichtigste Falle:** Die Stadt wird mit festem Zufall (`rnd()`) gebaut. Ein zusätzlicher Aufruf verschiebt alles Folgende, und Notizen, Farben und Türen treffen dann falsche Häuser. Darum:
- Häuser weglassen mit `ohne(fn)` (baut, behält aber nichts), Ersatz mit `ERSATZ.set('haus@x,y,z', …)`.
- Neues am Ende bauen, in `ruhe(fn)` oder nach eigenem `reseed(…)`.
- `det.js` bleibt der erste Import in `main.js`.
- Nachher prüfen, dass die Schlüssel (`wolkensteig.OBJS`) der übrigen Häuser gleich geblieben sind.

Weiteres:
- Materialien im Sammelnetz (`S.mat`): 4 Holz, 5 Stein, 6 Metall, 7 Backstein, 9 Stroh, 11 glatt, 12 Quader, 13/14 Feldstein, 34 Licht, 35 Sternglas.
- Wappen und Banner: `wappen.js`, `fahnen.js`; `adel` in `main.js` verbindet Adelshäuser, Karte und Banner. Besondere Gebäude: `civic.js`, `bauten.js`, `pennwood.js`.
- Stammsitz einer Familie: Vorlage ist `pennwood.js` (Aussen) mit `zimmer5.js` (Innen). Häuser weichen über `ERSATZ` und `WEICHT` (nimmt auch Fundament und Gerüst in `build.js` weg). `WAPPEN` (Banner) und `SITZE` (Karte, Orte im Tagebuch) stehen in `house.js`, Fahnen mit eigenem Wappen haben ein sechstes Feld. Laufende Zahnräder: `DREHT` mit `art: 'zahnrad'`.
- Räume: Muster in `zimmer3.js`/`zimmer4.js` (`{W, D, H, licht, bau, leben, leute, aktion}`), angemeldet in `zimmer.js` (`EIGEN`, `NACHNAME`) und `raeume.js` (`ARTEN`, `LADENART`).
- Läden: `LADEN` in `laeden.js`, Auslagen in `auslagen.js`.
- Ziele des Wegweisers: `ZIELE()` und `ORTE()` in `main.js`. Nach Neubauten prüfen, ob man zu Fuss hinkommt.
- Eingebaute Gespräche: `haendler.js` (`rolle`), `zimmer*.js` (`knoten`). Eigene in `rollen` gehen vor. `m` = Gesichtsausdruck, `b` = Bedingungen.
- Zwei Modi: Kreativ (alles erlaubt) und Abenteuer (kein Bauen, kein Freiflug, Zeit und Wetter automatisch), siehe `modus.js`.

## Stil
- Vorbilder: Tiny Glade und Ocarina of Time. Warme, kräftige Farben, verspielt und herzig, weiche runde Formen, viel Fachwerk, Efeu und Blumen, dazu Messing und Steampunk.
- Kein Z-Fighting. Geländer sind fest, aber überspringbar. Türen gross genug, Räume nur in Ich-Perspektive.
- Menüs: geschnitztes Holz mit bemalten Schildern, Icons als Goldrelief auf Rot im Holzring.
- Referenzbilder sind Grundidee, kein Muster zum Kopieren.
- Nicht erwünscht: Gamepad (vorerst), Tiere an Marktständen, Eis-, Spielwaren- und Süssigkeitenstand. Wie man Geld verdient, entscheidet die Auftraggeberschaft selbst.
- Geschlossene Läden (Tee und Kräuter, Laternenmacher, Druckerei) bleiben zu, bis dafür ein Raum gewünscht wird.

## Prüfen
Server im Projektordner: `(setsid nohup python3 -m http.server 8123 >/dev/null 2>&1 &)`. Er endet zwischen den Nachrichten. Braucht Python Playwright, Pillow und Chrome unter `/usr/bin/google-chrome`.
- `python3 pruefung/spiel.py skript.py [stand.json]`: Spiel öffnen und ein kleines Skript darin ausführen. Das Laden dauert etwa 15 Sekunden.
- `python3 pruefung/spiel.py pruefung/kamera.py`: Kamera frei stellen, Bilder nach `/tmp/z_rb_*.png`; `pruefung/collage.py <n>` setzt sie zusammen.
- `python3 pruefung/figuren.py mi`: Figuren einzeln ansehen.
- `pruefung/ablauf/*.py`: ganze Abläufe mit einem alten festen Stand. **Nacheinander** starten, sonst reicht der Speicher nicht. Nur die laufen lassen, die zur Änderung passen. Gut ist: keine Zeile mit `ERR`, `mobil.py` meldet `fehlt: []`.
- Meldungen zu `accounts.google.com` sind ohne Bedeutung.

## Offen
- Weitere Familiensitze nach den Notizen 49 bis 61: Stormblade, Hellborn, Spiritdancer, Everbloom, dazu Notiz 55 (Berg reparieren).
- Projektwebsite.
- Läden, die noch geschlossen sind.
- Weg, wie man im Abenteuer Geld verdient (Idee kommt noch).
