# VokaOrbit – aktueller Projektvertrag (V4)

Stand: 2027-01-01 · Etappe 1.3b – lokale PWA-Assets · Kandidat, keine Produkt-/Gerätefreigabe. Basis der Etappe: `4976faafdfe3e66e730e297d1483453bea844f99`; ursprünglicher main-Stand `998e2946c3e764bfc1b586b191053f53c2894a76`.

## Produkt, Schutz, Nicht-Ziele
Mobile-First Offline-Vokabeltrainer ohne Pflichtkonto oder externe Datenbank. Schützen: eigenständiges Orbit-Design/Emotionen/Animationen, Decks, Karten, Texteingabe/externe KI-Prompts, Karteikarten-, Quiz- und Lückentextmodus, XP/Level/Streaks, lokale Einstellungen und Backup-Formate. Offline-/PWA-Ziel ist nicht vollständig abgenommen. Keine ungefragten Frameworkwechsel, Backend-Anbindung, Quelldatei-/Assetlöschung, Datenmigration oder Online-Automatik. Supabase/Kotlin in alten Beispiel-Guidelines und Telegram in Strategiepapier sind nicht Teil des tatsächlichen Stacks.

## Technische Zuständigkeiten (Ist, keine Sollbehauptung)
- React 19, TypeScript 5.8, Vite 6, Tailwind 4, Motion, Dexie/IndexedDB, PWA; genau aufgelöste Pakete in `package-lock.json` (geprüft mit Node 24.24.0/npm 11.21.3).
- `src/App.tsx`: View-/Navigationszustand, Profil, Theme. `src/screens/` Ansicht; `src/components/` UI, Hints, Motion und Textimport; `src/hooks/` Lernsession, Settings und Statistik; `src/core/` Storage, Scheduler, Quiz/Cloze, Backup, Audio; `src/design/tokens.ts` und `src/index.css` Design. Kein Backend im aktuellen Code.
- `VokaOrbitDB` Schema 4: `decks`, `cards` (deckId), `reviews`, `quizReviews`, `clozeReviews` (cardId). Review-Grade 1–4, Zeitwerte Millisekunden, Intervalle Tage. Settings getrennt unter `vokaorbit_settings_v2` in LocalStorage; mehrere Hook-Owner aktuell Risiko VO-010. Backup v1/v2 ohne Cloze-Reviews (VO-006). Origin beachten, keine echte Nutzerdaten für Tests. Zeitgesteuerter eigener Interval-/Ease-Scheduler, noch kein vollständiges FSRS.
- Lokale Startwege: `npm ci`, `npm run dev`, `npm run lint`, `npm run build`, `npm run preview`. Dev-Adresse Port 3000, Preview ggf. andere Origin. Kein direktes `file://`-Öffnen der Vite-Quell-HTML versprechen.

## Geräte und Qualitätsziele
- **Samsung Galaxy S23 primär**, ältere/schwächere Android-Geräte verpflichtend berücksichtigen; S26 Ultra/Laptop ergänzend. Schwache Referenzhardware und Browser-Mindestversion noch offen (TBD). Ziel: Breite ab 360 CSS-px, Touch und Tastatur, reduzierte Bewegung, sparsame Hintergrundarbeit.
- Zielwerte (noch ungemessen): Standard 60 FPS bei normaler Interaktion, Eco möglichst stabil 30 FPS, Ultra für zusätzliche Effekte. Profile verändern ausschließlich visuelle Komplexität/Ressourcenverbrauch, niemals Lernregeln oder Datensicherheit. Messziele und Workloads in Etappe 7 konkretisieren; kein Leistungstest behauptet.

## Arbeitsweise und Kontext
Profil V4 Standard, für Datenmigration/Restore höhere Prüftiefe. Nutzerfreigabe 2027-01-01: selbstständig in kleinen kohärenten Etappen weiterarbeiten, solange kein zwingender Nutzertest fehlt; Risiken, Kriterien, Tests und Rückfall. Bei blockierender Abnahme oder folgenreicher Entscheidung stoppen. Keine Testdaten auf produktiver Origin. V4-Core + diese Datei + betroffener Abschnitt der ROADMAP/Fachquelle + tatsächlicher Git-Code genügen als Einstieg. Aktive Module M01/M02/M07/M09/M10/M12, M04/M08 bei Daten/Offline vertiefen; nur relevante Module gezielt laden. Die mitgegebene V4-ZIP ist keine Runtime-Abhängigkeit.

- [ROADMAP.md](ROADMAP.md): einziges aktives Backlog (Prioritäten, Etappen, stabile VO-IDs, Abnahme, Fachquellen); keine alten Vorschläge blind integrieren.
- [CHANGELOG.md](CHANGELOG.md): kompakte Historie. [TESTREPORT.md](TESTREPORT.md): prüfbare Nachweise; Evidenz nicht in mehreren Dateien duplizieren.
- [README.md](README.md): Einstieg, Start und Verweise. Historische [ConnectionGuide-Dokumente](ROADMAP.md#fachquellen-und-bestehende-planung-unver%C3%A4ndert) und übrige Fachdateien bleiben erhalten; bei Widerspruch aktueller Vertrag und verifizierter Code vor historischen Beispielplänen.

## Letzter Stand und nächste Etappe
Etappe 1.1: Installation, Typprüfung, Build, Dev/Preview-HTTP erfolgreich; Browser-/Android-/Offline-Prüfung offen. Etappe 1.2: nur Dokumente, Quell- und Abhängigkeitsstand geschützt. Alle offenen Befunde liegen in ROADMAP. Etappe 1.3a: ungenutzte GEMINI_API_KEY-Client-Definition entfernt; Dummy-Build/Config-Prüfung bestanden. Etappe 1.3b: lokale Icons und Plus Jakarta Sans Variable (Fontsource 6.0.2, OFL-1.1), eindeutige Precache-Assets; `npm run test:pwa` sowie isolierter 360×800 Chromium-Offline-Reload mit Testdeck erfolgreich. Nächster Schritt **1.3c**: Update-/Origin-Prüfung; installierte Android-PWA bleibt Geräteabnahme. Kein Produktionsmerge ohne vereinbarte Abnahme. Bestehenden Lernfortschritt vor Updates schützen; Backup-Risiken (VO-006–009) vor weiteren Features beseitigen. Geräteabnahme: isolierte Origin/Testprofil, temporäres Deck, Navigation und Reload; kein Import/Löschen echter Daten für Tests.
