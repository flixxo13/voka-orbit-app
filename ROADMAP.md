# VokaOrbit – kumulative Entwicklungsroadmap

Stand: 2027-01-02 · Basis: `a6c7d777d341a5d7d60c9d6f07246ae6ce84f691` (Etappe 3b.2). Diese Datei ist das einzige aktive Backlog. [CONTEXT.md](CONTEXT.md) enthält den aktuellen Projektvertrag, [TESTREPORT.md](TESTREPORT.md) die Nachweise. Alte Fachkonzepte bleiben unverändert und werden gezielt konsultiert. Ihre Aussagen über Markt, Implementierungsstand und externe Dienste sind keine aktuellen Nachweise.

## Reihenfolge und Abnahme

| Etappe | Umfang / Ziel | Abnahmekriterium | Status |
|---|---|---|---|
| 0 | Übernahme, Bestandsaufnahme | Basis-Commit und Dateien verifiziert | Erledigt |
| 1.1 | Start und Build | `npm ci`, `npm run lint`, `npm run build`, Dev/Preview-HTTP; UI-Geräteabnahme separat | Technisch geprüft; Geräte offen |
| 1.2 | Dokumentation und Planung | Alle bisherigen Fachdateien referenziert; offene Befunde mit stabiler ID/Prüfmethode; keine Runtime-Änderung | Erledigt |
| 1.3a | PWA-Konfiguration und Vertrauensgrenzen | Kein geheimer Client-Konfigurationswert, keine ungewollte Änderung der Origin/DB; Build/Manifest geprüft | Config-/Build-Test PASS |
| 1.3b | Lokale Icons/Schrift, vollständiges Assetinventar | Kein fehlerhafter Manifest-/Icon-Pfad; lokale Schrift mit belegter Lizenz oder Systemfont-Fallback; keine ungewollten Netzwerkrequests | Asset-/Browser-Smoke PASS |
| 1.3c | Offline-/Update-Prüfung | Frische Installation, Wiederöffnen ohne Netz, Update, Reload, bestehende Daten erhalten; Android-/Desktop-Abnahme; kein erzwungenes Cache-/Datenlöschen | Browser-Update/Offline PASS; echte Installation/Geräte offen |
| 2.1a | Datenvertrag/Backup-Export | Vertrag und Fixtures für alle 5 Tabellen + Settings; Versionierung und ältere Exporte; neuen Export erst mit kompatiblem Restore freischalten | Format v3 + Fixtures PASS |
| 2.1b | Validierung/Restore | Parse, Typen, IDs, Referenzen, Schema, Grenzen vor Schreibvorgang; ungültiges Backup bewirkt keine destruktiven Änderungen; vollständiger Roundtrip | Unit/Browser PASS; Geräte und Crash-Recovery offen |
| 2.1c | Merge/Sicherung | Explizite Identitäts- und Konfliktregel (auch gleichnamige Decks), zweimal identischen Import ohne Duplikate; keine Fremdreferenz/Teilimporte; Wiederherstellung bei Fehler | Test der konservativen Identitätsregel PASS; echte Geräte offen |
| 2.2 | DB-Integrität | Karten-/Decklöschung inkl. aller drei Review-Tabellen transaktional; andere Decks bleiben unverändert; Alt-Orphans gesondert bewerten, nie ungefragt bereinigen | Code/Pure-Test PASS; echte IDB-/UI-Abnahme BLOCKED |
| 3a | Gemeinsame Settings-Quelle | Persistenz vor Veröffentlichung, synchroner XP-Abzug, abgeleitetes Level, Legacy-Daten und Speicherfehler geschützt | Pure-Tests PASS, UI/Browser offen |
| 3b.1 | Karteikarten/Quiz: Review vor Feedback/XP | Speicherbestätigung vor Animation, Doppeltap-Sperre je Versuch/Weiterblättern, tatsächlicher XP-Abzug, Grade/Streak in einem Settings-Write | Pure-Tests PASS, UI/IDB offen |
| 3b.2 | Cloze und Hint-Persistenz | Einzelbewertungen vor Feedback, gezielter Retry, tatsächliche Hint-Kosten und Gutschriften einschließlich Einstieg, kein Timer-Schreiben | Pure-Tests PASS, UI/IDB offen |
| 3c | Tagesziel/Statistiken | Eindeutige heute datierte Review-Karten, getrennt von Sessionlimit und Fälligkeit; konsistente klassische Zustände und Deckfilter, Ziel einstellbar | Pure-Tests PASS, UI/IDB offen; kein vollständiges Ereignisjournal |
| 4 | Scheduler/Lernlogik | Regeln und Fixtures für alle vier Grades, Abbruch, Fälligkeit, Grenzen bei Wiederholungen; FSRS-Option mit Migrationsplan erst nach Vergleich | Offen |
| 5 | Lernmodi | Karteikarten, Quiz, Cloze, Hints; Sprach-/Mehrwortfälle, eindeutige Antworten, kleine Decks, leere Sessions, negative Tests | Offen |
| 6 | Mobile UX | Fehlerfreie Aufgabenpfade bei 360 CSS-px, Touch/Tastatur, sichere Navigation, Kontrast, Fokus, reduzierte Bewegung | Offen |
| 7 | Performance/Motion | Messbare Startzeit, Framezeiten und Ressourcen; Eco/Standard/Ultra mit identischen Lernfunktionen, kontrollierbare Effekte; keine optische Regression ohne Entscheidung | Offen |
| 8 | Erweiterungen | Eselsbrücken, Visualisierungen, adaptive Schwierigkeit, KI-Prompt-Verbesserungen nach Einzelplanung und Freigabe | Backlog |
| 9 | Produktreife | Offline-Daten, Release-Kandidat, Geräte- und Recovery-Abnahme; optionale Plattformanbindungen separat entscheiden | Backlog |

**Priorität:** P0 Datenverlust, falsche Zuordnung oder Sicherheitsrisiko; P1 Lernfunktion/Verfügbarkeit; P2 UX/Performance; P3 optionale Erweiterungen. P0-Risiken stehen vor neuen Designs/Features. Keine echte Nutzerdaten für Testfälle. PWA-Installation/Updates nicht als freigegeben bewerben, bevor Datenmigration und Offline-Abnahme geklärt sind.

## Aktives Befundregister

Status `CODE` = im Code belegtes Problem, kein Laufzeittest; `PRÜFEN` = gemeldetes/abgeleitetes Risiko, reproduzieren; `IDEE` = noch nicht freigegebene Erweiterung. IDs dauerhaft beibehalten, bei Behebung mit Test-ID und Changelog-Eintrag abschließen.

| ID | Priorität | Befund / Quelle | Etappe und Prüfmethode | Status |
|---|---|---|---|---|
| VO-001 | P1 | Startskript auf fehlende server.ts; React-Typen fehlten | 1.1; Install, Lint, Build und HTTP | Technisch behoben, Geräte offen |
| VO-002 | P1 | Manifest referenziert fehlende Icons (`vite.config.ts`, kein `public/`) | 1.3b; Pfade und echte Manifest-Installation | Assets PASS; Geräteinstallation offen |
| VO-003 | P1 | Externer Google-Font + CSS-Import-Warnung (`src/index.css`) | 1.3b; Build ohne CSS-Import-Warnung, lokale Schrift und Netzwerk-Smoke | PASS (Build/Browser); ältere Geräte offen |
| VO-004 | P0 | `vite.config.ts` definiert `process.env.GEMINI_API_KEY` für Client-Build; kein aktiver Consumer in src belegt | 1.3a; entfernen falls ungenutzt; Test-Build mit Dummy-Key, kein Schlüssel im Client; kein realer Leak behauptet | Config-/Dummy-Build PASS |
| VO-005 | P1 | Vollständiger Offline-Start, Update/Origin und PWA-Installierbarkeit nicht abgenommen | 1.3c; Browser offline/online und gleicher Origin-Test | Browser-Smoke/Update PASS; Geräteinstallation und weitere Szenarien offen |
| VO-006 | P0 | `backup.ts` v2 enthält keine `clozeReviews`; Restore lässt alte Cloze-Daten stehen | 2.1a/b; sämtliche Reviews vergleichen, ID-Kollisionen vermeiden, Altbackup-Hinweis | Behoben in 2.1a/b, DAT-B01/B05; Geräte offen |
| VO-007 | P0 | Alt-Merge legte jedes Deck/Karte neu an; 2.1c erkennt exakte Inhalte, eindeutige Review-Ergänzungen und schützt Konflikte | 2.1c; wiederholter Import, gleichnamige Decks, Teilfehler und Referenzen | DAT-M01–05 PASS; keine globale Identität, alte Duplikate bleiben |
| VO-008 | P0 | Backup-Validierung prüft Arrays, aber nicht Zeilen/IDs/Settings, Größe/Beziehungen; Settings-Restore früher außerhalb IDB-Transaktion; getrennte Speicher bleiben | 2.1b; falsche Typen/FKs/Duplikate, Fehler zwischen IDB und LocalStorage; Recovery statt erfundener Cross-Storage-Atomarität | DAT-F01/B02–04 PASS; Prozessabbruch/mehrere Tabs offen |
| VO-009 | P0 | Alt-Löschung übersprang Cloze-Reviews und war nicht atomar; zentrale Transaktionen, geschützte Anlage-/Review-Pfade und read-only Diagnose implementiert | 2.2; drei Review-Tabellen, Fehler-Rollback, unbeteiligte Daten | DAT-I01 PASS; DAT-I02–05 BLOCKED |
| VO-010 | P0 | Separate `useSettings()`-Instanzen in App/Learn/Quiz wurden durch einen Dokument-Store ersetzt; synchroner Return-Wert und Fehlerzustände | 3a; XP-Aufrufe, Level, Theme, Profil, Streak synchron und nach Reload | SET-01–10 PASS; Browser/UI, 3b-Feedback und echte Parallel-Tabs offen |
| VO-011 | P0 | Review-Speicherung nach Animationstimer in Learn/Cloze; 3b.1 startet Learn/Quiz sofort und wartet vor Feedback; 3b.2 speichert gelöste Cloze-Zeilen einzeln vor Rundenanimation | 3b.1/.2; sofortiges Verlassen nach Bewertung, langsame/fehlerhafte DB, Doppeltap | ATT-01–05 und CH-01–05 PASS (Core); UI/IDB offen |
| VO-012 | P1 | `useStats`: Due/Overdue und Detailansicht in 2.1c auf neuesten Review umgestellt; „gelernt“ bei später vergessener Karte unklar; Deck-Aktivstatus/Zähler abweichend gemeldet | 3; aktiv/inaktiv, neu/fällig/vergessen, 1 vs. mehrere Reviews, kein negativer Zähler | DAT-M06 und ST-01–06 PASS (Core); UI/IDB offen; keine Beherrschungsquote |
| VO-013 | P1 | Again-Requeue vorhanden (`useSession`); wiederholte schwere Karten, Neustart, Streak-Länge 20, freiwilliges Lernen nicht fälliger Karten | 4; begrenzte Wiederholungen, definierte Zähler, Tages-/Session-Streak abgrenzen, Abbruch | PRÜFEN |
| VO-014 | P1 | `fsrs.ts` ist eigener Interval-/Ease-Scheduler, kein vollständiges FSRS | 4; fachliche Vergleichstests, Kompatibilität, keine stille Umstellung | CODE |
| VO-015 | P1 | Quiz-Optionen biased shuffle im Hook trotz Fisher-Yates im Core; doppelte Antwortwerte/kleine Decks möglich; Beispiele beim Wechsel prüfen | 5; eindeutige Optionen, korrekte Antwort genau einmal, Restart, Fehlerzustand | CODE/PRÜFEN |
| VO-016 | P1 | Cloze verwirft 1–2 Restkarten; Eingabefilter schließt Leerzeichen und viele Unicode-Zeichen aus; `deckId` nicht an Core übergeben; Zielwort/Beispielsatz-Richtung heuristisch | 5; 1/2/3/4 Karten, Mehrwort, Diakritika, Deckwahl, echte Lücke, Zielwörter ohne Beispielsatz | CODE |
| VO-017 | P1 | Buchstabenhint falsch platziert, zu wenige Buchstaben, Mehrwort, XP Soll: Fehlerabzug wie Grundbelohnung; Beispielsatz wieder einklappen | 5; reproduzierbare Hint-Sequenz inkl. Wiederholungsbuchstaben, XP-Kosten/Bonus separat definieren | PRÜFEN |
| VO-018 | P1 | Import akzeptiert 4 Felder auch leer; 500-Karten-Limit vorhanden; Längenlimits/Confirm/Sicherheit bei großen Eingaben prüfen | 2/5; leer, 501, große Zeichenmenge, fehlerhafte Zeilen, Doppelklick | CODE/PRÜFEN |
| VO-019 | P1 | Scrollposition bei Orbit→Launch/Quiz, Profil-Scroll einfrieren gemeldet; Reset nutzt native confirm | 6; Android Navigation, Scroll-Restore, Bestätigung und Abbruch ohne Datenverlust | PRÜFEN |
| VO-020 | P2 | Header XP, vier Grade-Texte/Icons, Swipe-Zuordnung, Kartenwechsel-Zähler/Zeitsperre | 6; 360px, Tastaturalternative, keine unbeabsichtigte Bewertung | PRÜFEN |
| VO-021 | P2 | Glassmorphism, Header-Glow, Planetfarben pro Hint stabil, unterscheidbare Farben; Design-System erhalten | 7; repräsentative Screenshots, Kontrast, keine Blink-/Überlagerungsprobleme | PRÜFEN |
| VO-022 | P2 | Initialer JS-Chunk 1.07 MB; Animationen/Queries erst profilieren; Zielgeräte schwächer als S23 | 7; gleiches Szenario, Start p95, Framezeit p95, Draw/Update-Kosten und Memory-Trend | CODE/PRÜFEN |
| VO-023 | P3 | Eselsbrücken, Visualisierung, adaptive Schwierigkeit und drei Lernphasen, optionale Sprach-/Beispielsatzmethoden | 8; Einzel-Spezifikation und Lernziel, keine Pflicht-KI/API | IDEE |
| VO-024 | P3 | Marktrecherche, Telegram/Cloud-/Monetarisierungskonzepte, mögliche zukünftige Native-Schnittstelle | 9; nur mit Nutzerentscheidung und Datenschutz-/Offline-Vertrag | IDEE |
| VO-025 | P1 | Fehlerzustände bei Quiz/Cloze-Laden und fehlgeschlagenen Schreibvorgängen; klassischer Hook hat try/finally | 3/5; DB-Fehler, kein Hängen im Spinner, „erneut versuchen“ | CODE |
| VO-026 | P2 | Backup-Erinnerung und Speicherstatus aus strategic_analysis/UI_UX_OrbitScreen; persist()-Anfrage vorhanden, keine belegte Sicherung durch persist() | 6/9; sachlicher lokaler Status, letzte Download-Auslösung, optionaler Reminder, 360px ohne Überdeckung | IDEE |
| VO-027 | P2 | Globale stabile Deck-/Kartenidentität fehlt; konservativer Merge erhält abweichende Decks separat, kein Änderungs-Sync | 9; nur mit Migrations-/Konfliktvertrag, Backup-Kompatibilität, keine automatische Alt-Deduplizierung | IDEE |

## Fachquellen und bestehende Planung (unverändert)

[KONZEPTPRUEFUNG.md](KONZEPTPRUEFUNG.md) dokumentiert die begonnene kritische Prüfung der bestehenden Ideen und den Vertiefungsplan nach Fachgebiet. Originale bleiben unverändert.

| Dokument | Verwendung |
|---|---|
| [BugsAndFix.md](BugsAndFix.md) | Nutzerbeobachtungen; VO-007, 012–013, 017–021, 023 |
| [VokaOrbit QA & Code-Analyse](VokaOrbit%E2%80%93QA_%26_Code-Analyse_Report.md) | Historischer Audit mit 18 IDs; aktueller Abgleich in TESTREPORT |
| [readme_todo_docs_planung.md](readme_todo_docs_planung.md) | Hub-and-spoke-Dokumentationskonzept |
| [LernmodusSRSLogik_Aufbau.md](LernmodusSRSLogik_Aufbau.md) | Lernrhythmus, Wiederholungen, Abbruch, Streak |
| [LückentextModus.md](L%C3%BCckentextModus.md) | Drei-Satz-Ansatz, Word-Bank, Hilfen und Übersetzungen |
| [Design_System.md](Design_System.md) | Maßgebliche visuelle Leitidee, Tokens, Motion und Komponenten; mit tatsächlichem Code abgleichen |
| [UI_UX_OrbitScreen.md](UI_UX_OrbitScreen.md), [UI-UX-Bugs-Fixes](UI-UX-Bugs-Fixes) | Orbit, Decks und mobile Navigation |
| [UI_UX_AnaylseUndOptimierung_Lernquizmodus.md](UI_UX_AnaylseUndOptimierung_Lernquizmodus.md) | Quiz-UI, Feedback, Top-Bar |
| [UI_UX_Icons](UI_UX_Icons), [PlanetenDesignFixes.md](PlanetenDesignFixes.md) | Icon- und Planetendesign |
| [Sonnenanimation](SonnenAnimationImDesignSystemMit3DEffektResourcenschonendMitCSSTexturen.md), [Motion-/Logo-Spezifikation](Spezifikationsplan%3AMotionDesign%26Logo-Inszenierung.md) | Ressourcenschonende visuelle Inszenierung; Konzepte, keine pauschale Integrationsfreigabe |
| [Marktanalyse_Planung/UI_UX.md](Marktanalyse_Planung/UI_UX.md), [strategic_analysis.md](strategic_analysis.md) | Historische Markt-/Strategie-Ideen; bei späterer Umsetzung aktualisiert verifizieren |
| [ConnectionGuide/AI_MASTER_PROMPT.md](ConnectionGuide/AI_MASTER_PROMPT.md), [AI_WorkFlow.md](ConnectionGuide/AI_WorkFlow.md), [PROMPT_ENGINEERING_FOUNDATIONS.md](ConnectionGuide/PROMPT_ENGINEERING_FOUNDATIONS.md), [VokaOrbit_GuideLines.md](ConnectionGuide/VokaOrbit_GuideLines.md) | Workflow, Ideen, Altanforderungen; Supabase/Kotlin und `ConnectionGuide.txt` sind hier keine belegten Runtime-Anforderungen. V4 + aktueller Projektvertrag gelten vor veralteten Beispielplänen. |

## Nächster Prüfblock nach 3c

Vor Produktionsmerge: `scripts/integrity-browser-smoke.py` mit echtem IndexedDB sowie bisheriges `backup-browser-smoke.py` erneut ausführen. 2.2 bleibt Kandidat bis zur Laufzeitprüfung. 3a/3b.1/3b.2/3c sind unabhängig davon als Kandidaten umgesetzt. Danach 4: Scheduler/Retry-Regeln und begrenzte Wiederholungen; fachliche Spezifikation aus KONZEPTPRUEFUNG. Keine automatische Löschung vorhandener Orphans, kein behaupteter Recovery-Export. Sicherungen aus dem alten Stand behalten.

## Abnahmerahmen für jede Etappe

Eine kohärente Änderung, erwartetes Verhalten und Negativfall vorab festlegen. Code/Abhängigkeiten gegen Basis vergleichen; Build, statische Prüfung und betroffene fachliche Tests ausführen. Nachweise in TESTREPORT, Ergebnis in CHANGELOG, offenen Status hier und CONTEXT aktualisieren. Geräte-/Offline-Tests ausdrücklich offen lassen, solange sie fehlen. Nur explizit freigegebene Änderungen integrieren; keine ungefragte Schema-/Designmigration. Zwei erfolglose Reparaturansätze derselben Hypothese: isolieren und Fehlerursache neu prüfen.
