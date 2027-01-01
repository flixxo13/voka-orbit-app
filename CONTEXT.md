# VokaOrbit – Projektkontext (V4)

Stand: 2027-01-01 · Etappe 1.1 – Start-/Build-Grundlage · Kandidat, keine Gerätefreigabe.
Ausgangsbasis: `main` / `998e2946c3e764bfc1b586b191053f53c2894a76` (60 Dateien, Blob-Hashes geprüft).
Profil: Standard (V4); für Datenmigrationen/Restore risikogerecht strengere Prüfung.

## Produkt und Schutz
Offline-First Vokabeltrainer ohne Pflichtkonto oder externe Datenbank. Vorhandenes Orbit-Design, Decks, Karten, Texteingabe/KI-Prompt, Karteikarten-, Quiz- und Lückentextmodus, XP/Level/Streaks, lokale Einstellungen und Backup-Formate erhalten. Keine ungefragten Frameworkwechsel oder neuen Backend-Abhängigkeiten.

- Haupttestgerät: Samsung Galaxy S23; ältere/schwächere Android-Geräte ausdrücklich einbeziehen; S26 Ultra und Laptop ergänzend.
- Zielwerte (noch ungemessen): Standard 60 FPS bei normalen Interaktionen, Eco möglichst stabil 30 FPS, Breite ab 360 CSS-Pixeln, sparsame Hintergrundaktivität, reduzierte Bewegung. Eco/Standard/Ultra sollen nur Effekte, nicht Lernregeln oder Datensicherheit verändern. Konkrete schwächere Referenzhardware noch TBD.
- Stack: React 19, TypeScript 5.8, Vite 6, Tailwind 4, Motion, Dexie/IndexedDB, PWA; tatsächlich aufgelöste Versionen in `package-lock.json`. Keine bestehenden Runtime-Abhängigkeitsbereiche geändert; neue Lockdatei basiert auf erster frischer Auflösung der vorhandenen Bereiche. Node 24.24.0/npm 11.21.3 in dieser Prüfung; weitere Node-/Browser-Versionen offen.
- Persistenz: `VokaOrbitDB` Schema 4 (decks, cards, reviews, quizReviews, clozeReviews); `vokaorbit_settings_v2` in LocalStorage. Origin beachten; kein Datenmodellwechsel in Etappe 1.1.
- Arbeitsweise: ConnectionGuide und V4-Core, kleine geprüfte Schritte, Rückfall über Basiscommit, keine Freigabe ohne passende Tests. M01/M02/M07/M09/M10/M12 aktiv; M04/M08 bei Backup-/Offline-Arbeiten vertiefen.

## Letzte Änderung und Nachweise
- `dev` nutzt Vite statt fehlender `server.ts`; React-19-Typen als Dev-Abhängigkeiten, Lockfile und `.gitignore` ergänzt.
- `App.tsx`: ausschließlich nicht erreichbaren Launch-Aktivzustand an der nur außerhalb von Lern-/Launch-Screens sichtbaren Navigation als `false` ausgedrückt. Keine sichtbare Verhaltensänderung beabsichtigt.
- README: Installation mit `npm ci`; Start, Build, Preview und Origin-Grenze erläutert.

| Prüfkriterium | Beleg / Ergebnis | Status |
|---|---|---|
| AC-1 Saubere Installation | `npm ci --no-audit --no-fund` erfolgreich; 620 Pakete; Lock-SHA256 unverändert `98e30a93aea06c4056643814c5a854f413b15cf84228aebec7ffefb88610e853` | PASS |
| AC-2 Typprüfung | `npm run lint` (tsc --noEmit), Exit 0; vorher Fehler wegen fehlender Typen; danach redundanter Launch-Vergleich korrigiert | PASS |
| AC-3 Produktionsbuild | `npm run build`, Vite 6.4.6, Exit 0; PWA-Dateien generiert | PASS |
| AC-4 Dev-Start | `npm run dev -- --host 127.0.0.1 --strictPort`; Vite ready, HTTP-Index mit `/src/main.tsx` | PASS (HTTP) |
| AC-5 Preview | `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`; HTML, JS, CSS, Manifest, SW-Registrierung HTTP 200 | PASS (HTTP) |
| AC-6 Browser-Render/Android | Browser-Smoke-Test blockiert: lokales Chromium-Binary fehlt; kein S23- oder schwächerer Gerätetest erfolgt | BLOCKED |
| AC-7 Regression/Offline | Keine fachlichen Funktionen verändert; vollständiger UI-, Daten- und Offline-Test noch nicht durchgeführt | UNTESTED |

Build: JS 1070.95 kB (gzip 318.85 kB), CSS 115.14 kB (gzip 18.00 kB); Warnung Chunk >500 kB; CSS-Import-Reihenfolgewarnung für externe Google-Schrift. npm warnt zu veralteten transitiven Paketen und Install-Scripts; kein Security-Audit durchgeführt. Keine Behauptung vollständiger Offline- oder Regression-Freigabe.

## Offene Befunde und Reihenfolge
1. Etappe 1.2: bestehende Planung konsolidieren; aktuelle CONTEXT als Anker fortführen, Roadmap/Changelog/Testreport bei Bedarf getrennt. Historie erhalten.
2. Etappe 1.3: PWA-Icons, externe Schrift, Client-API-Key-Konfiguration, echte Offline-/Update-/Origin-Prüfung.
3. Etappe 2: Backup ignoriert clozeReviews; Mehrfach-Merge dupliziert Daten, Merge nicht atomar; Löschpfade lassen Cloze-Reviews zurück. Validierung, Altformat, negative Fälle und Transaktion/Rollback prüfen.
4. Etappe 3: zentraler Settings-/XP-State, Review-Speicherung, Zählerdefinitionen.
5. Etappe 4–5: aktueller Scheduler FSRS-ähnlich, nicht vollständiges FSRS; Quiz-/Cloze-/Karteikartenlogik, Mehrwort-/Unicode-Eingabe und Restkarten, Abbruch/Recovery.
6. Etappe 6–9: Mobile UX, Design/Motion-Performance nach Messung (Bundle/Start/Framezeiten), Lernfeatures, Produktreife. Keine Implementierung der Leistungsprofile in 1.1.

Nächste Abnahme: Desktop- oder S23-Smoke-Test (Start, Orbit, Navigation, temporäres Testdeck, Reload). Für Tests keine echten Lerndaten löschen; getrennte Origin/Testprofil verwenden. Danach nächste Etappe. Git-Stand der Ausgangsbasis nicht überschreiben, bis Kandidat geprüft.
