# Quiz-Kids

Lernspiele für Kinder von vier bis fünf Jahren, die **gemeinsam als ein Team** an einem Tablet spielen.
Lesen muss niemand können: Fips, der Fuchs, liest alles vor. 100 Aufgaben in 22 Spielarten sind dabei, und nach dem
ersten Öffnen läuft alles auch ohne Internet.

**Spielen:** <https://jb-io.github.io/webapp.quiz-kids/>

![Startseite mit Fips und dem Startknopf](docs/bilder/01-start.png)

## So wird gespielt

1. **Los geht’s!** startet eine bunte Runde mit acht Aufgaben. Unter **Spiele** lässt sich eine einzelne Spielart wählen.
2. Fips liest die Aufgabe vor. Der gelbe Lautsprecher oder die Sprechblase wiederholt sie.
3. Für jede gelöste Aufgabe gibt es einen Stern, und Fips rückt einen Schritt weiter Richtung Schatztruhe.
4. In der Truhe steckt ein neuer Sticker für das gemeinsame Album.

Es gibt keinen Zeitdruck, keine Punkte gegeneinander und kein „Falsch!“. Nach zwei Fehlversuchen leuchtet die Lösung.
Passt eine Aufgabe gerade nicht, tauscht der blasse Knopf mit den zwei Pfeilen sie gegen eine andere.
Eine unterbrochene Runde geht beim nächsten Start weiter. Statt zu ziehen kann man auch tippen: erst das Teil, dann das Ziel.

| Spielauswahl | Schatztruhe |
|---|---|
| ![Auswahl der Spielarten](docs/bilder/02-spiele.png) | ![Geschafft: ein neuer Sticker](docs/bilder/08-geschafft.png) |

| Zählen | Puzzle |
|---|---|
| ![Zählen](docs/bilder/03-zaehlen.png) | ![Puzzle](docs/bilder/04-puzzle.png) |

| Labyrinth | Unterschiede |
|---|---|
| ![Labyrinth](docs/bilder/05-labyrinth.png) | ![Unterschiede suchen](docs/bilder/06-unterschiede.png) |

## Die 22 Spielarten

| Spielart | Was die Kinder tun | `type` im Katalog |
|---|---|---|
| 🧩 Puzzle | Teile an ihren Platz ziehen | `jigsaw` |
| 🔀 Schiebepuzzle | Teile über das freie Feld verschieben | `slide` |
| 🔤 Anfangsbuchstaben | Bilder zum Buchstaben ziehen, A zu Apfel | `letters` |
| ⏰ Uhr stellen | Zeiger auf die Uhrzeit drehen | `clock` |
| ➕ Zusammenzählen | Addieren bis 10, mit Bildern zum Nachzählen | `add` |
| 🔢 Zahlen finden | Zählen oder eine gehörte Zahl antippen | `number` |
| 🔍 Unterschiede suchen | Zwei Bilder vergleichen | `differences` |
| 🐭 Labyrinth | Mit dem Finger den Weg zum Ziel finden | `maze` |
| 🧶 Fadensalat | Linien verfolgen: Wer kommt ans Ziel? | `tangle` |
| 🃏 Paare finden | Karten aufdecken und merken | `memory` |
| 👤 Schattenbilder | Bilder auf ihren Schatten ziehen | `shadow` |
| 🧺 Einsortieren | Dinge an den passenden Ort bringen | `sort` |
| 🐣 Reihenfolge | Nach Größe oder Ablauf ordnen | `order` |
| 🔴 Muster | Eine Reihe fortsetzen | `pattern` |
| 🤔 Was passt nicht? | Das Bild finden, das nicht dazugehört | `oddone` |
| 👆 Alle finden | Alles Passende antippen | `findall` |
| 🍒 Mehr oder weniger | Mengen vergleichen | `compare` |
| 🎵 Reime | Das Reimwort finden | `rhyme` |
| 🐮 Wer macht das Geräusch? | Hören und zuordnen | `noise` |
| ✨ Punkte verbinden | In der Zahlenfolge verbinden | `dots` |
| ✏️ Nachspuren | Buchstaben und Ziffern mit dem Finger nachfahren | `trace` |
| 👍 Stimmt das? | Daumen hoch oder runter | `yesno` |

![Uhr stellen](docs/bilder/07-uhr.png)

## Elternbereich

Der Reglerknopf oben rechts auf der Startseite führt zum Elternbereich. Davor steht eine kleine Malaufgabe.

- Aufgaben pro Runde (5, 8 oder 12), Schwierigkeit, Töne, automatisches Vorlesen, Stimme testen
- Spielarten und einzelne Fragen ausschalten oder ausprobieren
- Schwierigkeit je Spielart: eine Spielart antippen und „Leicht“ oder „Schwer“ wählen. Acht Spielarten können mehr:

  | Spielart | Sehr schwer | Profi |
  |---|---|---|
  | Schiebepuzzle | 9 Felder, 10 Züge | 9 Felder, 16 Züge |
  | Labyrinth | 9 × 6 Felder | 11 × 7 Felder |
  | Paare finden | 8 Paare | 10 Paare |
  | Zahlen finden, Zusammenzählen | 11 bis 15 | 16 bis 20 |
  | Mehr oder weniger | bis 10, nur eins Unterschied | bis 15, nur eins Unterschied |
  | Puzzle | 12 Teile | 16 Teile |
  | Fadensalat | 5 Kreuzungsstellen | 8 Kreuzungsstellen |

- Fragenkatalog als JSON speichern, einen eigenen laden, zum mitgelieferten zurückkehren
- Sterne und Sticker löschen

![Elternbereich](docs/bilder/09-eltern.png)

## Aufs Tablet bringen

1. <https://jb-io.github.io/webapp.quiz-kids/> im Browser öffnen (Android: Chrome, iPad: Safari).
2. Im Menü **Zum Startbildschirm hinzufügen** wählen. So startet die App im Vollbild, und der Browser räumt Sterne und Sticker nicht so schnell weg.
3. Einmal mit Internet starten, danach geht es ohne.

Fips bringt seine Stimme mit. Nur Fragen aus einem eigenen Katalog liest die Stimme des Tablets. Fehlt dort eine deutsche:

- **Android:** in den Einstellungen nach „Sprachausgabe“ suchen und das deutsche Sprachpaket installieren
- **iPad:** Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch

Ganz ohne Server: `npm run build` erzeugt `dist/quizkids-offline.html`. Die Datei läuft per Doppelklick im Browser.

Einstellungen, Sterne und Sticker liegen nur im jeweiligen Browser, nichts wird hochgeladen.

## Fragenkatalog erweitern

Alle Fragen stehen in `src/catalog/katalog.json`, die Felder jeder Spielart erklärt `src/core/types.ts`. Beispiel:

```json
{
  "id": "add-aepfel", "type": "add", "level": 1,
  "prompt": "Zwei Äpfel und noch einer. Wie viele sind es?",
  "a": 2, "b": 1, "pic": { "emoji": "🍎", "name": "Apfel" }, "options": [2, 3, 4],
  "fact": "Zwei und eins sind zusammen drei."
}
```

`prompt` wird angezeigt und vorgelesen, `spoken` ersetzt ihn beim Vorlesen, `fact` hören die Kinder nach der Lösung.
`level` 1 ist leicht, 2 schwerer; die Stufen „Sehr schwer“ und „Profi“ baut die App selbst daraus (`src/core/difficulty.ts`). `npm run check:catalog` prüft den Katalog, `npm run check:catalog -- datei.json` einen eigenen.

Danach nimmt `npm run voice` die neuen Texte auf (Linux, `ffmpeg`; lädt beim ersten Mal rund 140 MB) und legt sie in
`src/voice/fips.bin` ab.

Ohne Programmieren geht es auch: im Elternbereich den Katalog speichern, die Datei bearbeiten und wieder laden.

## Entwickeln

Node.js ab 22.18:

```bash
npm install
npm run dev             # http://localhost:3000
npm test                # Regeln, Speicherung und Katalog
npm run check:catalog   # nur der Katalog, mit genauen Meldungen
npm run voice           # nimmt neue Texte mit Fips’ Stimme auf
npm run build           # dist/ samt Offline-Datei
npm run preview         # dist/ ausliefern, danach in einem zweiten Terminal:
npm run check:ui        # spielt alle Aufgaben im echten Chrome durch, dazu Stimme, Eltern, offline
npm run screenshots     # erneuert die Bilder dieser Seite
```

Einzelne Teile prüft `PARTS=flow,speech npm run check:ui`, Bilder dazu sammelt `SHOTS=<ordner>`, und
`BASE=https://jb-io.github.io/webapp.quiz-kids/` prüft die veröffentlichte Seite.

Ein Push nach `master` prüft alles und veröffentlicht über `.github/workflows/pages.yml` auf GitHub Pages. Dafür einmalig
in den Repository-Einstellungen unter *Pages* „GitHub Actions“ wählen. Aufbau und Entscheidungen: `Architecture.md`.

Lizenz: GPL-3.0. Die Schrift Fredoka steht unter der SIL Open Font License (`src/app/fonts/OFL.txt`).
Fips’ Stimme: [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice) (CC0), gesprochen mit [Piper](https://github.com/rhasspy/piper).
