# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Sprache: Code und Kommentare auf Englisch, UI-Texte und Dokumentation auf Deutsch.

## Befehle

```bash
npm run dev                                 # http://localhost:3000
npm run build                               # tsc --noEmit && vite build -> dist/
npm run typecheck                           # node --test merkt Typfehler nicht
npm test                                    # node:test, src/core und Katalog
npm run check:catalog                       # prüft src/catalog/katalog.json (oder eine andere Datei)
npm run preview                             # dist/ ausliefern, nötig für die beiden nächsten
npm run check:ui                            # spielt den ganzen Katalog im echten Chrome
npm run screenshots                         # Bilder der README
```

## Regeln

- **Zielgruppe 4 bis 5 Jahre, Nichtleser.** Kein Text ohne Vorlesen, kein Zeitdruck, kein „Falsch!“, Tippziele ab 72px.
- **Das Spiel scrollt nie**, auch nicht bei 1180×740 und hochkant bei 800×1180.
- **`Architecture.md` bei jeder Architekturänderung im selben Schritt aktualisieren.**
- **`src/app` → `src/core`, nie umgekehrt.** `src/core`, `scripts/` und `test/` laufen ohne Bundler: Importe mit `.ts`,
  nur löschbare Syntax (keine Enums), Typen als `import type`.
- **Keine neuen Laufzeitabhängigkeiten, nichts von fremden Servern laden** (A2).
- Fremde Kataloge nur über `normalizeCatalog()`.
- Bedienung immer für Finger und Maus prüfen; Ziehen geht immer auch als Antippen (erst Teil, dann Ziel).
- Lösungsattribute im DOM (Architecture.md, Abschnitt 4) gehören zum Vertrag, `check:ui` hängt davon ab.
