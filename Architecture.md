# Architektur — webapp.quiz-kids

Stand: 2027-01-01 · React + TypeScript auf framework-freiem Kern

Diese Datei hält die tragenden Entscheidungen fest und wird bei jeder Architekturänderung mit aktualisiert.
Aufbau und Werkzeuge folgen `webapp.quiz`, es gibt aber keine Abhängigkeit dorthin.

## 1. Zielbild

Kinder von vier bis fünf Jahren spielen gemeinsam als ein Team an einem 12"-Tablet (quer, auch hochkant), auch ohne Netz.
Sie können nicht lesen: Alles Wichtige wird vorgelesen oder ist ein Bild.

Nicht-Ziel: Wettbewerb, Zeitdruck, Punktabzug, Konten, Server, Frageneditor.

## 2. Entscheidungen

| # | Entscheidung | Begründung | Konsequenz |
|---|---|---|---|
| A1 | **Vite + React + TypeScript, Hash-Routen**, `base: './'` | Läuft unter jedem Unterpfad und von der Platte | Keine Sonderfälle für GitHub Pages und `file://` |
| A2 | **Keine weiteren Laufzeitabhängigkeiten, nichts von fremden Servern** | Muss offline und als Einzeldatei laufen | Töne per WebAudio, Stimme als mitgelieferte Aufnahmen (A12), Zeichnungen als SVG im Code |
| A3 | **`src/core` ist pur**: kein DOM, kein React | Regeln und Katalogprüfung sind ohne Browser testbar | `src/app` → `src/core`, nie umgekehrt. Importe mit `.ts`, nur löschbare Syntax |
| A4 | **Ein Vertrag je Fragetyp** (`src/app/kinds/contract.ts`): Die Ansicht besitzt ihre Bedienung und meldet nur gelöst, Fehlversuch, Teilschritt | 22 sehr verschiedene Bedienungen passen in kein gemeinsames Antwortformat | Spielseite, Stimme, Töne und Belohnung kennen keinen Fragetyp. Neue Typen brauchen Typ, Prüfung, Ansicht, Eintrag in `registry.tsx` und `labels.ts` |
| A5 | **Fehler kosten nichts.** Nach zwei Fehlversuchen leuchtet die Lösung (`hint`) | Vierjährige sollen jede Aufgabe selbst zu Ende bringen | Ein Stern je gelöster Aufgabe, ein Sticker je Runde |
| A6 | **Der Fragenkatalog liegt im Repository** (`src/catalog/katalog.json`) und ist Teil der App | Anders als bei `webapp.quiz` sind die Fragen nicht privat; die App ist sofort spielbar | `check:catalog` und die Tests prüfen jede Frage. Eigene Kataloge lassen sich im Elternbereich laden |
| A7 | **Bilder sind Emojis**, höchstens Unicode Emoji 12, jedes mit gesprochenem Namen | Offline, scharf in jeder Größe, keine Lizenzfragen | Aussehen hängt vom Gerät ab. Puzzle, Suchbilder, Punktebilder sind eigene SVG |
| A8 | **Offline über eigenen Service Worker und Einzeldatei** `dist/quizkids-offline.html` | Wie `webapp.quiz` | Braucht HTTPS oder `localhost`; die Einzeldatei nicht |
| A9 | **Prüfbare Lösung im DOM** (Abschnitt 4) | `check:ui` spielt den ganzen Katalog mit echten Touch-Ereignissen durch | Die Attribute sind Teil des Vertrags |
| A10 | **Die Runde rückt beim Lösen vor, nicht bei „Weiter“** (`core/round.ts`); Überspringen tauscht die Aufgabe aus | Neu laden darf keinen Stern kosten und keinen doppelt geben; ein Kind darf nie feststecken | Gibt es keinen Ersatz, wird die Runde kürzer |
| A11 | **Klicks bei mehreren Fingern** erzeugt `components/touch.ts` | Browser senden `click` nur für den ersten Finger, hier tippen aber mehrere Kinder zugleich | Gilt für `button`, `a` und `[data-drop]`. Ersatzklicks tragen `detail: 1` |
| A12 | **Fips spricht mit Aufnahmen** (`src/voice/fips.bin`, erzeugt von `npm run voice` mit Piper und der freien Stimme „Thorsten“, CC0). Die Gerätestimme liest nur Texte ohne Aufnahme | Gerätestimmen klingen je nach Tablet blechern oder fehlen; alle Sätze der App stehen vorher fest | Jeder Satz muss über `spokenTexts()` in `core/spoken.ts` auffindbar sein, `test/voice.test.ts` meldet fehlende. Eigene Kataloge klingen gemischt. Eine Datei statt Hunderter: ein Abruf, und der Service Worker übernimmt sie bei Updates aus dem alten Cache. Kommt sie beim ersten Besuch nicht binnen 4 s, spricht das Gerät |
| A13 | **Schwierigkeit je Spielart** (`typeLevels`): 1 und 2 wählen Fragen des Katalogs aus, 3 und 4 bauen jede Frage der Spielart beim Spielen schwerer um (`raise()` in `core/difficulty.ts`) | Der Katalog hat nur wenige Fragen je Spielart; so reichen die höheren Stufen für alle, auch für eigene Kataloge | Gleicher Seed, gleiche Frage; Runde und Fortschritt kennen nur die id. Nur Spielarten aus Zahlen und Größen haben Stufe 3 und 4. Nennt ein Text die geänderten Zahlen, ersetzt ihn `raise()`, jeder Ersatz steht in `spokenTexts()` |

## 3. Aufbau

```
src/core/          pure Logik: types.ts zuerst lesen
                   draw.ts, path.ts: SVG-Bausteine und Linien; board.ts: Raster und Anordnung
                   difficulty.ts: Stufen über den Katalog hinaus (A13)
                   spoken.ts: alles, was gesprochen wird; voicepack.ts: Format der Aufnahmen (A12)
src/voice/         fips.bin, erzeugt von scripts/voice.mjs
src/catalog/       katalog.json, 100 Fragen (A6)
src/app/kinds/     eine Ansicht je Fragetyp, contract.ts, registry.tsx
                   parts, PickOne, Counting, Board: Bausteine zum Antippen und Ziehen
                   finger.ts, useDrag.ts: Bedienung mit einem Finger, auch wenn weitere aufliegen
src/app/pages/     Start, Spielauswahl, Spiel, Belohnung, Album, Eltern
src/app/components/ Stimme, Töne, Konfetti, Symbole
src/app/state/     Einstellungen, Runde, Fortschritt
src/app/styles/    base.css (Vorgaben), shell.css, kinds-tap.css, kinds-draw.css
src/sw/            Vorlage des Service Workers (A8)
scripts/           check-catalog, ui-check (Teile laufen nebeneinander, je ein Chrome), screenshots, chrome (Treiber)
test/              node:test gegen src/core, den Katalog und die Klassennamen der Stylesheets
```

## 4. Lösungsattribute für `check:ui`

Koordinaten sind Anteile (0 bis 1) der Breite und Höhe des Elements, das das Attribut trägt.

| Bedienung | Attribute |
|---|---|
| Antippen | `data-right` an jedem richtigen, noch offenen Element; nach dem Treffer entfällt es |
| Paare finden | jede verdeckte Karte trägt `data-pair="<n>"`, gleiche Zahl gehört zusammen |
| Ziehen | Teil: `data-item="<id>"` und `data-goal="<zone>"`, Ziel: `data-drop="<zone>"`; liegt das Teil richtig, entfällt `data-item` |
| Schiebepuzzle | das nächste zu schiebende Feld trägt `data-right` |
| Uhr | Zifferblatt: `data-clock="<Stunde>:<Minute>"` als Ziel; Zeiger: `data-hand="hour"` / `data-hand="minute"`; Knopf zum Bestätigen: `data-confirm` |
| Labyrinth, Nachspuren | Fläche: `data-strokes="[[[x,y],…],…]"`, jede Liste ist ein Strich mit dem Finger |
