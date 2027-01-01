# VokaOrbit - Offline-First Vokabeltrainer

VokaOrbit ist ein Mobile-First-Vokabeltrainer mit Orbit-Design und lokaler Datenhaltung. Die App verwendet derzeit einen eigenen FSRS-ähnlichen Spaced-Repetition-Scheduler (kein vollständiges FSRS). Das Ziel ist die vollständig offline nutzbare Lern-App ohne Pflichtkonto; PWA-Installation und Offline-Updates sind noch nicht vollständig abgenommen.

## Starten des Projekts

1. **Abhängigkeiten installieren:**
   ```bash
   npm ci
   ```

2. **Entwicklungsserver starten:**
   ```bash
   npm run dev
   ```
   Standardadresse: `http://localhost:3000`.

   TypeScript-Prüfung: `npm run lint`. Produktionsbuild: `npm run build`, Asset-/Precache-Prüfung: `npm run test:pwa`, anschließend `npm run preview`. Der Preview-Server kann eine andere Origin verwenden; lokale Lerndaten sind an die Browser-Origin gebunden.

3. **PWA nutzen:**
   Die App ist als PWA konzipiert. Ein Offline-Reload und ein Update zwischen den Entwicklungsständen 1.3a/1.3b wurden in einem isolierten Desktop-Chromium erfolgreich geprüft. Installation und Offline-Nutzung hängen weiterhin vom Browser, einer geeigneten Origin und den noch offenen realen Geräteprüfungen ab. Den Browser-Speicher nicht löschen und die Origin nicht ungeprüft wechseln: IndexedDB/LocalStorage enthalten die Lerndaten. Die Quell-`index.html` ist keine direkt per Datei-URL startbare Standalone-App. Der aktuelle Backup-Export hat bekannte Einschränkungen (siehe ROADMAP).

## Erste Schritte

1. **Erstes Deck anlegen:**
   - Klicke auf dem Dashboard auf das `+` Icon oben rechts.
   - Gib dem Deck einen Namen (z.B. "Spanisch") und wähle die Sprache.
   - Klicke auf "Erstellen".

2. **Vokabeln importieren mit KI:**
   - Gehe zum Tab "Import".
   - Wähle dein Ziel-Deck aus.
   - Nutze den **KI-Vokabel-Prompt**: Gib ein Thema ein (z.B. "Im Restaurant") und klicke auf "Kopieren".
   - Füge diesen Prompt in eine KI deiner Wahl (Gemini, ChatGPT, Claude) ein.
   - Kopiere die Antwort der KI (die Liste im Textformat).
   - Füge die Liste in das Feld "Vokabeln einfügen" ein.
   - Klicke auf "Prüfen" und dann auf "Jetzt anlegen".

3. **Lernen:**
   - Klicke auf dein Deck im Dashboard.
   - Nutze die Orbit-Karten: "Aufdecken" zeigt die Lösung.
   - Bewerte deinen Lernerfolg (Nochmal, Schwer, Gut, Leicht). Der Scheduler berechnet den nächsten Wiederholungszeitpunkt anhand der Bewertung und der bisherigen Lernintervalle.

Viel Erfolg beim Lernen im Orbit! 🚀

## Entwicklung nach V4

| Datei | Zweck |
|---|---|
| [CONTEXT.md](CONTEXT.md) | Aktueller Projektvertrag, Stack, Schutz, nächster Schritt |
| [ROADMAP.md](ROADMAP.md) | Aktive Etappen, Befundregister und alle bisherigen Fachquellen |
| [CHANGELOG.md](CHANGELOG.md) | Deltas der Entwicklung |
| [TESTREPORT.md](TESTREPORT.md) | Tatsächliche Tests, statische Befunde, offene Abnahmen |

Die bestehenden Fachkonzepte und Fehleranalysen bleiben erhalten und sind über die Roadmap auffindbar. Für neue Aufgaben zuerst Kontext und relevante Roadmap-Etappe lesen, dann tatsächlichen Code und betroffene Fachreferenz prüfen. Haupttestgerät: Galaxy S23; ältere/schwächere Android-Geräte werden ausdrücklich berücksichtigt.
