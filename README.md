# Wolkensteig

Ein gemütliches Erkundungsspiel im Browser. Du läufst, gleitest und fliegst durch Sindaril, eine Stadt am Berghang mit Fachwerkhäusern, Holzstegen, Luftschiffen und Dampfrohren.

Das Spiel ist in Entwicklung.

## Starten

Es braucht keine Installation, nur einen kleinen lokalen Webserver, zum Beispiel mit Python:

```
python3 -m http.server 8123
```

Danach im Browser `http://localhost:8123` öffnen.

## Steuerung

| Taste | Wirkung |
| --- | --- |
| W A S D | gehen, W doppelt: rennen |
| Leertaste | springen, in der Luft nochmals: gleiten |
| Maus ziehen | umsehen |
| V | Ich-Perspektive |
| E | Werkzeuge für Notizen und Gestaltung |
| I | Inventar |
| M | Karte |
| G | Glocke am Steg läuten und ein Schiff rufen |
| N | Bewohner gestalten, an einen Ort setzen |
| H | Hauptmenü mit Einstellungen (Farbfilter, Tastenbelegung) |
| F | Freiflug |

## Aufbau

- `index.html`: Seite und Menüs
- `stil.css`: Aussehen, Holzdesign «Ladenschilder»; `src/symbole.js`: Icons, `bilder/`: Holzmaserungen
- `src/`: das Spiel in JavaScript-Modulen, ohne Build-Schritt
- `src/main.js`: Start, Spielfigur, Kamera, Ablauf
- `src/build.js`, `src/house.js`, `src/bauten.js`: Stadt und Gebäude
- `src/leute.js`: Figuren mit Frisuren, Kleidung und Zubehör
- `src/bewohner.js`: Figuren-Editor und die gestalteten Bewohner in der Stadt
- `src/garderobe.js`: weitere Frisuren, Kleider, Hüte, Mäntel, Rucksäcke, Waffen und Schilde mit Familienwappen
- `src/reisende.js`: Bewohner, die mit Liften, Luftschiffen und Ballonen reisen
- `src/glocken.js`: Glocken an den Anlegestegen
- `src/einstellungen.js`, `src/tasten.js`: Farbfilter und Tastenbelegung
- `vendor/`: Three.js
- `fonts/`: Schriften Almendra, Federo und Overlock

Für die Arbeit mit Claude: `CLAUDE.md`. Prüfwerkzeuge: `pruefung/`.

## Fremde Bestandteile

- [Three.js](https://threejs.org), MIT-Lizenz, siehe `vendor/three-LICENSE.txt`
- Schriften Almendra, Federo und Overlock, SIL Open Font License 1.1, siehe `fonts/`
