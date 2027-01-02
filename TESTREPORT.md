# VokaOrbit – Test- und Auditregister

Statuskonvention V4: PASS (benanntes Kriterium erfüllt), FAIL (Test/Beleg zeigt Abweichung), BLOCKED (Voraussetzung fehlt), UNTESTED (nicht geprüft), N/A (nicht anwendbar). Ein statischer CODE-Befund ist kein Browser-/Geräte-PASS. Keine Abnahme durch reine Dokumentation. Sammlung tatsächlicher Nachweise und noch offener Tests; aktive Befunde/Abnahmen siehe [ROADMAP.md](ROADMAP.md).

## Etappe 3c – Kartenstatus und Tagesziel (Kandidat)

Basis `a6c7d777d341a5d7d60c9d6f07246ae6ce84f691`; synthetische Review-Snapshots, kein echter DB-/Browser-Test.

| Test | Befehl / Abnahme | Status |
|---|---|---|
| ST-01 | Neue Karten offen, nicht gelernt; globale aktive Decks, inaktive Einzelstatistik, fehlendes Deck ignoriert | PASS |
| ST-02 | Vergessen nach älterem Erfolg, Neuester mit ID-Tie-Breaker, Grade-Durchschnitt, Fälligkeit | PASS |
| ST-03 | 20/7/13, Duplikat über Modi und Again zählt als einmal bearbeitet, unabhängig von Fälligkeit | PASS |
| ST-04 | UTC-Tagesgrenze, Zukunftsdatierung, Tagewechsel ohne fiktiven Nullstand während Neuladen | PASS |
| ST-05 | Fälligkeit bei fortschreitender Uhr, Ziel aus/überschritten, leerer Bestand | PASS |
| ST-06 | Neuberechnung aus gespeicherten Zeilen, Deaktivierung und Löschung, keine verwaisten Tageskarten | PASS |
| ST-R01 | `npm run test:stats` 6/6; Cloze/Hint 5/5, Attempt 5/5, Settings 10/10, Backup 41/41, Integrität 3/3; zusammen 70; Lint, Build, PWA | PASS |
| ST-R02 | Echte IDB-Transaktion/LiveQuery, Decktoggle, neue Bewertung, Reload/Import/Restore, Mitternacht und Sichtbarkeit, Ziel-Eingabe und Speicherfehler, 360 px | BLOCKED (Chromium-Binary fehlt) |
| ST-R03 | Messung auf S23/schwächerer Hardware inklusive großer Datenbestände | UNTESTED |

Tageszahl stammt aus erhaltenen Review-Zeilen, keine vollständige Lernereignishistorie; Restore/Merge kann datierte Zeilen einbringen, explizite Löschung vermindert Zahl. Keine erfundene Rückrechnung oder persistierter Sessionrest. UTC wie bisheriger Streak; Überfälligkeit relativ zur lokalen Mitternacht. Aktuelle klassische Lernphase bei Grade 1 oder Intervall unter einem Tag; andere Lernmodi beeinflussen Tagesaktivität, nicht diesen Kartenstatus. Offen = neu + fällig. Read-only Snapshot aus fünf Tabellen (alle Review-Tabellen gescannt, keine neuen Indizes), je Ansicht kompakte Kartenkeys und neueste klassische Reviews; Detailtexte nur in Statistik. Minutentimer nur sichtbar, DB-Neuladen bei UTC-Tageswechsel/LiveQuery-Invalidierung, keine garantierte Echtzeit auf Minutenebene oder bei suspendiertem Browser. Keine DB-/Backupversion geändert. Chunk-Warnung besteht weiter; keine Messung auf Geräten. UI- und Prozessabbruchtests bleiben offen.

## Etappe 3b.2 – Cloze und Hint (Kandidat)

Basis `f5bf6a2028c17a1fd574f5cd1e35efd0fdf40ec7`; synthetische Promises/Storage. Keine echte IndexedDB/React-Laufzeit.

| Test | Befehl / Abnahme | Status |
|---|---|---|
| CH-01 | Einzelne Zeile sofort speichern, vor Commit kein Erfolgsstatus, parallele Eingabe blockiert | PASS |
| CH-02 | Fehlgeschlagene Zeile gezielt erneut speichern, zuvor gelöste Zeilen und Grade bleiben erhalten | PASS |
| CH-03 | Unvollständige Eingabe, leere Runde, verschiedene Commit-Reihenfolgen, bisheriges Grade-Verhalten | PASS |
| CH-04 | Hint-Einstieg, erfolgreicher Abzug/Gutschrift, Doppeltap-Einstieg und terminale Sperre | PASS |
| CH-05 | XP-Mangel/Quota-Fehler: tatsächliche Bilanz, kein fiktiver XP-Abzug oder -Gewinn | PASS |
| CH-R01 | `npm run test:cloze-hint` 5/5, Attempt 5/5, Settings 10/10, Backup 41/41, Integrität 3/3; zusammen 64 Tests; Lint, Build, PWA | PASS |
| CH-R02 | Reale UI/IDB, schneller Abbruch während/zwischen einzelnen Row-Writes, Wiederholung einer Zeile, Hint-Animationen und rasche Mehrfachtaps, Fehleranzeige | BLOCKED (Chromium-Binary fehlt) |
| CH-R03 | DAT-I02–05, ATT-R02, Android S23/ältere Geräte | BLOCKED/UNTESTED |

Cloze: erfolgreiche Einzelbewertungen bleiben beim Abbruch der Gruppe erhalten; laufende Writes bei Prozessabbruch, Remount oder parallelen Sessions sind nicht garantiert. Kein persistierter Session-Resume. Erfolgsstatus erst nach Store-Commit. Hint: Bilanz ist flüchtig, tatsächliche XP bleiben in LocalStorage; kein neuer Abrechnungsvertrag für abrupten Prozessabbruch. Einzelne Animations-/Touch-Sperren im Code, noch kein echter UI-Nachweis. Keine Änderung der Schedulerformel, Grade, Kosten, DB- oder Backupversion. Unicode-/Mehrwortfilter, Restgruppen, Deckwahl, visuelle Effekte und Schwachgeräteprofil nicht in diesem Schritt korrigiert.

## Etappe 3b.1 – Bewertung vor Feedback (Kandidat)

Basis `4ea04f43dd9ff1c293a29905ed0131a4fcf2c0f7`; synthetische Promises/Storage, keine echte IndexedDB/React-Laufzeit. Kein neues Paket oder Schema.

| Test | Befehl / Abnahme | Status |
|---|---|---|
| ATT-01 | Save beginnt sofort, XP nach aufgelöstem Promise, doppelte Eingabe und doppeltes Weiterblättern gesperrt, neuer Versuch erst nach Transition | PASS |
| ATT-02 | Save-Fehler: keine XP, kein Advance, Retry erlaubt | PASS |
| ATT-03 | Review bestätigt, XP-Buchung wirft Fehler: Review wird nicht wiederholt | PASS |
| ATT-04 | Grade-Werte unverändert, einmaliger Bonus und Level aus einem Settings-Write | PASS |
| ATT-05 | Keine fiktiven XP bei unzureichendem Guthaben/Quota, kein negativer Kontostand | PASS |
| ATT-R01 | `npm run test:attempt` 5/5, Settings 10/10, Backup 41/41, Integrität 3/3; zusammen 59 Tests, TypeScript, Build, PWA | PASS |
| ATT-R02 | Reale Learn-/Quiz-UI: schnelle Rückkehr/Unmount während Save/Feedback, doppelter Tap/Swipe, dieselbe Restkarte nach Nochmal, DB-/Quota-Fehler, Restart | BLOCKED, Browser-Binary fehlt |
| ATT-R03 | DAT-I02–05 und Android-/Mehrtab-Prüfung | BLOCKED/UNTESTED |

Bewertungsversuch ist pro angezeigter Karte gesperrt, kein globaler Session-Lock; schneller Remount während Schreibvorgang, Prozessabbruch und parallele Tabs nicht abgenommen. Kein Replay- oder Resume-Contract. Review-Commit und XP-Schreibvorgang sind nicht crash-atomar. Historische Grade-XP und Streak-Bonus getrennt angezeigt (Grade-Verlauf ohne Bonus); XP-Gesamtstand enthält Bonus. Hint-Einstieg schützt den Abzug, übrige Hint-Bilanz und Cloze bleiben 3b.2; bestehende Review-Überschreibregel bleibt, keine vollständige Ereignishistorie für Tagesziele. Kein Schluss auf physische Geräteperformance aus Pure-Tests.

## Etappe 3a – gemeinsame Settings-Quelle (Kandidat)

Basis `57c3117fcbfbe89ae632e45fc7018e28d37b2bf7`. Node 24, synthetischer Storage-Adapter; keine echten Lerndaten.

| Test | Befehl / Abnahme | Status |
|---|---|---|
| SET-01–02 | Defaults ohne Startschreiben, stabiler Snapshot, Legacy-Teilsettings und unbekannte Felder, abgeleitetes Level | PASS |
| SET-03–04 | Zwei Observer, synchrone Rückgabe, Levelauf-/abstieg, unzulässige Beträge, kein Überziehen | PASS |
| SET-05–06 | UTC-Tageswechsel, Streak-Bonus einmal pro Tag, Serienbruch, gemischte schnelle Änderungen, Reload über neuen Store | PASS |
| SET-07–10 | Quota-Fehler, ungültige Rohdaten unverändert, externer geschriebener Zustand, Lesefehler/Recovery, ungültiges Update/XP-Overflow | PASS |
| SET-R01 | `npm run test:settings` 10/10; `npm run test:backup` 41/41; `npm run test:integrity` 3/3; `npm run lint`, `npm run build`, `npm run test:pwa` | PASS |
| SET-R02 | Echte Hook-/React-/Browser-Laufzeit, Reload und StorageEvent, XP-Header/Hint, Profil/Theme, Fehleranzeige; DAT-I02–05 erneut | BLOCKED (Chromium-Binary weiterhin fehlt) |
| SET-R03 | Android S23/ältere Geräte, Leistungs- und Mehrtab-Test | UNTESTED |

Build: JS 1089.40 kB (gzip 325.34), CSS 124.01 kB (gzip 22.23), 18 Precache-Einträge (1324.37 KiB). Bestehende >500-kB-Chunk-Warnung, keine Performance-Freigabe. Kein neues Paket, DB-Schema oder Backupformat. Prüfungen der Observer sind keine React-Laufzeitprüfung. Der Store publiziert erst nach erfolgreichem LocalStorage-Schreiben; Lesefehler schützen alte Rohdaten, solange diese nicht wieder gültig sind. Nicht erfasst: gleichzeitig schreibende Tabs, Prozessabbruch, Cross-Storage-Atomarität, vollständige XP-/Review-Reihenfolge, tatsächliche XP-Feedbackwerte bei fehlgeschlagenem Schreiben (3b). UTC-Tagesgrenze bleibt bewusst erhalten; lokale Tagesregel und Lernzielzähler in 3c. Keine Produktfreigabe.

## Etappe 2.2 – referenzielle Integrität (Kandidat)

Basis `b027b01b84de30ec4e9588d25a19a01413e63cb2`. Node 24, keine Schema-/Paketversionsänderung. Alle Testfälle synthetisch; keine echten Lerndaten gelesen oder verändert.

| Test | Befehl / Abnahme | Status |
|---|---|---|
| DAT-I01 | `npm run test:integrity`: 3/3 Counter-Tests (gesund/leer, fehlendes Deck/Karte, drei Review-Modi, Mehrfachereignisse, getrennte Reportkopie). `npm run test:backup` 41/41 | PASS (44 Unit-Tests) |
| DAT-I02 | Core-Laufzeittest: Deck-/Kartenlöschung, leeres Deck, alle Review-Modi, Fremddeck unverändert, absichtliche Fehler und vollständiger Rollback | BLOCKED, Skript vorbereitet |
| DAT-I03 | Späte Review-/Kartenanlage, parallele Löschung/Schreiben, Bulk-Add-Rollback | BLOCKED, Skript vorbereitet |
| DAT-I04 | Echte IDB-Diagnose künstlicher Orphans, unveränderte Datensätze, Blockierung des gewöhnlichen Backups, alte Orphans nicht bereinigt | BLOCKED, Skript vorbereitet |
| DAT-I05 | 360-px-Diagnose-UI, Löschbestätigung/Fehlerzustände, bisheriger Backup-Browser-Smoke | BLOCKED, Diagnoseprüfung im Skript, übrige UI-Prüfung zusätzlich offen |
| DAT-I06 | `npm run lint`, `npm run build`, `npm run test:pwa`; `python -m py_compile scripts/integrity-browser-smoke.py` | PASS |

Blocker: nach Umgebungsneustart fehlt `/tmp/chromium`, Systemwrapper `/usr/bin/chromium` hat kein ausführbares Ziel. Separater Browser erreicht lokalen Testserver nicht; keine Umgehung. Skript ist syntaktisch geprüft, nicht in IndexedDB ausgeführt. Reproduktion mit isoliertem Profil: `npm run dev -- --host 127.0.0.1 --port 3000 --strictPort`, danach `python scripts/integrity-browser-smoke.py --chromium-path /pfad/zu/chromium` und `python scripts/backup-browser-smoke.py --chromium-path /pfad/zu/chromium`. Keine Produktfreigabe aus Unit-Tests ableiten.

Build JS 1087.73 kB (gzip 324.48), CSS 123.91 kB (gzip 22.22); 18 Precache-Einträge (1322.64 KiB), bestehende Chunk->500-kB-Warnung. Manuelle Diagnose liest nur bei Klick, behält IDs/Counter statt Texte in der Accumulator-Struktur; keine Aussage über Laufzeit auf schwachen Smartphones. Bericht prüft fehlende Beziehungen, nicht vollständige Feldvalidität. Kein automatischer Repair, kein Recovery-Export; normales Backup kann bei alten Orphans scheitern. Prüfsnapshot ist keine kontinuierliche Überwachung. Gemeinsame Review-Transaktion prüft die Existenz der Eltern; kein allgemeiner Schutz gegen ID-Neubelegung in gleichzeitigem Restore anderer Tabs. Grade-Formel unverändert. Lern-XP in Learn wird noch vor Review gespeichert, Cloze-Batch kann teilweise gespeichert sein; nächste Etappe 3/5. Kein physischer Android-Test.

## Etappe 2.1c – konservativer Merge und aktueller Review

Basis `6679e1ba434e5252a24299047c1bf305fecb431e`. Node 24, Chromium 158, Loopback-/synthetische Daten, 360×800 CSS-px, Touch/mobile emuliert. Wiederholung der Backup-/Rollback-Tests aus 2.1a+b, ohne Schema- oder Paketversion zu ändern.

| Test | Befehl / Ergebnis | Status |
|---|---|---|
| DAT-M01 | `npm run test:backup`: 41/41 (26 Format, 13 Merge, 2 Review-State); exakte strukturelle Gleichheit trotz anderer IDs/Feldreihenfolge, Mehrfach-/Konfliktfälle, verschiedene Sprachen, Mehrfachereignisse, keine Eingabemutation | PASS |
| DAT-M02 | `scripts/backup-browser-smoke.py`: fünf echte IDB-Tabellen, zweimal identischer Import fügt null Datensätze hinzu, exakter Snapshotvergleich inklusive Settings; neuer Review in jedem Modus zugeordnet, erneut null | PASS |
| DAT-M03 | Gleichnamiges anders befülltes Deck bleibt separat, anschließender Wiederholungsimport unverändert; mehrere identische Deck-/Karteninhalte und Review-Zeitkonflikte im Pure-Test | PASS |
| DAT-M04 | Künstliche Schreib-/Quota-/Commit-Fehler, Restore-/Merge-Rollback, ungültige Quelle; zwei parallele identische Merge-Transaktionen nur einmal eingefügt, künstlicher lokaler Orphan blockiert Merge ohne Änderung | PASS |
| DAT-M05 | 360-px-UI identischer Merge meldet 0 neue Decks/Karten; Export v3/Legacy-Warnung, Restore-Bestätigung, ungültige Datei und v2-Reload erneut erfolgreich | PASS |
| DAT-M06 | Synthetische Karten mit altem fälligen und neuerem nicht fälligen Review: alle drei echten Due-Queries liefern keine Karte. Quiz-/Cloze-Schreiben verwendet neueren Intervallwert (7×2,5=17,5), alter Datensatz bleibt unverändert. Klassische Submit-Auswahl und Statistikdetails nutzen denselben Selector; deren komplette UI-Interaktion nicht separat neu getestet. | PASS (Core) |
| DAT-M07 | `npm run lint`, `npm run build`, `npm run test:pwa` | PASS |

Build: JS 1082.01 kB (gzip 322.88), CSS 123.89 kB (gzip 22.21), 18 eindeutige PWA-Precache-Einträge (1317.03 KiB). Bestehende Chunk->500-kB-Warnung bleibt. Keine App-Abhängigkeit, keine Netzwerkfunktion neu. Kein echter Gerätetest oder Performance-Nachweis.

**Identitätsvertrag:** Deck-Metadaten inklusive Sprache, Name, Erstellzeit, Aktivzustand und zusätzliche JSON-Felder plus exakte Karteninhalte (inkl. Erstellzeit/Beispielen), unabhängig von lokalen IDs und Reihenfolge. Eindeutige Karten erhalten fehlende Review-Multimengen je Modus (maximale beobachtete Anzahl identischer Ereignisse); abweichende Review-Payloads zum selben Zeitpunkt bleiben lieber in separatem Deck. Mehrdeutige Gruppen matchen nur vollständige Graphen eins zu eins, sonst erhalten sie eine Kopie. Kein Case-folding oder Text-Ähnlichkeitsmerge, keine Überschreibung/Löschung vorhandener Datensätze, Einstellungen bleiben unverändert. Wiederholungsimport ist für unveränderten Datenstand idempotent, kein allgemeiner Sync bei zwischenzeitlichem Umbenennen/Editieren. Bereits duplizierte Daten werden nicht zusammengelegt. Abweichende lokale Aktivzustände können getrennte Kopien erzeugen. Bei älteren Backups ohne globale IDs bleibt echte Herkunft unbekannt; identische Inhalte werden als gleich behandelt, nicht als Herkunftsbeweis. Identischer Zeitstempel im aktuellen Review wird deterministisch über größere lokale ID entschieden; Konflikte aus bestehenden Daten werden nicht gelöscht.

**Ressourcen/Restarbeit:** Zusammenführungsplanung linear in Datensätzen plus Sortierung der Karten-/Review-Schlüssel; vollständige lokale Daten werden für den Vergleich gelesen. Bulk-Insert pro Tabelle, kein per-Zeile-Add mehr. Gesamtgrenze 200.000 Datensätze vor Schreiben; Exportgrenze 32 MiB bleibt, kombinierte Dateigröße durch Merge nicht garantiert. Große Datenmengen/ältere Geräte ungemessen, keine vollständige Crash-Atomicity für Restore über zwei Speicher, keine allgemeine Multi-Tab-Freigabe. Andere Zähler, Lernmodus-Abbruch, XP und Scheduler-Formeln bleiben separat.

## Etappen 2.1a+b – Backup v3 und Restore

Basis `4b0a1e2c9d07041162b2835b4ec95d316b0e0e6c`, 2027-01-01. Keine Paket- oder DB-Schemaänderung. Node 24, Chromium 158, Python Playwright, isolierte Loopback-Origin und Browserkontext (360×800 CSS-px, Touch/mobile emuliert), ausschließlich künstliche Fixtures.

| Test | Befehl / Ergebnis | Status |
|---|---|---|
| DAT-F01 | `npm run test:backup`: 26 Tests; v3-, v1/v2-Formen, IDs, Referenzen aller Review-Modi, Datums-/Settings-Werte, ungültiges JSON, Sonderfelder, Größenlimit, mehrere Reviews je Karte | 26/26 PASS |
| DAT-B01 | `scripts/backup-browser-smoke.py`: fünf echte IndexedDB-Tabellen, Snapshot, Datei-Parse und Restore; exakter Datenvergleich, Theme erhalten | PASS |
| DAT-B02 | Ungültiger FK bei direkt aufgerufenem Restore/Merge; alter Zustand aller Tabellen und Settings unverändert | PASS |
| DAT-B03 | Künstlicher Fehler beim Anlegen eines Cloze-Reviews, nach anderen Schreibvorgängen: Restore und Merge vollständig zurückgerollt | PASS |
| DAT-B04 | Künstlicher LocalStorage-Quota-Fehler abortiert IDB; künstlicher IDB-Abort direkt nach Settings-Schreibvorgang stellt alte Settings wieder her, Tabellen unverändert | PASS |
| DAT-B05 | v1 ohne Settings/Quiz/Cloze ersetzt alte Tabellen und behält lokale Einstellungen; v2 über UI bestätigt, Reload, Erfolgsmeldung, alte Cloze-Reviews entfernt | PASS |
| DAT-B06 | Merge fügt alle fünf Tabellen mit neuen IDs und korrekten Beziehungen hinzu; lokale Settings unverändert | PASS (Append, keine Dedup-Freigabe) |
| DAT-B07 | 360-px-UI: Export-Download v3 mit Cloze, separate Ersetzbestätigung, Zurück, ungültige Dateiauswahl entfernt vorherige Preview, Legacy-Warnung | PASS |
| DAT-B08 | `npm run lint`, `npm run build`, `npm run test:pwa` | PASS |
| DAT-B09 | Reale Android-Geräte, riesige Sicherungen, mehrere Tabs und abrupter Prozessabbruch, bereits beschädigte lokale Daten und wiederholter identischer Merge | UNTESTED / offen |

Reproduktion: `npm run dev -- --host 127.0.0.1 --port 3000 --strictPort`, danach `python scripts/backup-browser-smoke.py --chromium-path /pfad/zu/chromium` (optional `--serverless` nur für isolierte Testumgebung). Die Testseite lädt echte Core-Module. Keine externen Dienste oder Test-Abhängigkeiten im App-Build. Build: JS 1077.79 kB (gzip 321.24), CSS 123.86 kB (gzip 22.21); 18 Precache-Einträge (1312.88 KiB), bestehende Chunk->500-kB-Warnung. Keine Performance-Freigabe.

Entscheidungen/Grenzen: v3 verlangt alle fünf Tabellen, Legacy-Felder werden nur dort normalisiert, wo bisherige Formate sie nicht enthielten. 32 MiB/200.000 Datensätze als konservative vorläufige Schutzgrenze, nicht als gemessene Kapazität älterer Geräte. Ungültige lokale Beziehungen verhindern Export; Alt-Orphans werden nicht ungefragt gelöscht. Settings und IDB sind unterschiedliche Speicher; nachgewiesene Fehlerkompensation ist **keine** Garantie bei Prozessabbruch oder parallelen Tabs. V1/V2 können nicht enthaltene Lernhistorie nicht rekonstruieren. Deduplizierung und gleichnamige Decks in 2.1c. Sicherungen verbleiben im lokalen Workflow; keine echten Lerndaten im Test.

## Etappe 1.3c – echter Update-/Offline-Smoke-Test

Basis `f6c053fbe99ffd548233c5277f79824651e7f4ff`, 2027-01-01. Alte Build-Quelle: 1.3a `4976faafdfe3e66e730e297d1483453bea844f99`, Git-Tree `1d32856f81dde30dc19958355955c339aa9f7f2b`; aus Git-Tree separat aufgebaut (npm-Abhängigkeiten vorhandenes node_modules, neuer Font unbenutzt im alten Build). Neuer Build aus 1.3b. Isolierter temporärer Python-Loopback-HTTP-Server mit wechselndem Dist-Verzeichnis und `Cache-Control: no-store`; keinerlei Produktionsdaten. Chromium 158.0.8127.0/Playwright, 360×800, Touch/DPR2 emuliert.

Reproduzierbar mit Python Playwright, installierter Chromium-Binary und zwei vorhandenen Produktionsbuilds; z.B. `python scripts/pwa-update-smoke.py --old-dist /pfad/zu/1.3a/dist --new-dist dist --chromium-path /pfad/zu/chromium` (Flag `--serverless` nur für isolierte serverless Binary, wie hier getestet). Kein Python-/Browserpaket in App-Abhängigkeiten.

| Test | Beleg / Ergebnis | Status |
|---|---|---|
| UPD-01 | Alte App mit Service-Worker-Controller auf neuer Origin; Profil und Testdeck über UI, dann Testkarte und ein Review jeder Art synthetisch per IndexedDB-Transaktion. Genau 1 Eintrag je aller fünf Tabellen und Testprofil. | PASS |
| UPD-02 | Server schaltet auf neuen Stand, `registration.update()`, **controllerchange** abgewartet, neues Manifest (de, maskable), Reload zeigt neuen lokalen Font und Testdeck. Exakter Objektvergleich aller fünf Tabellen plus Settings unverändert. | PASS |
| UPD-03 | Netzwerk im Browserkontext offline; Reload zeigt vorhandenes Testdeck; exakter Vergleich aller fünf Tabellen/Settings unverändert, navigator.onLine=false; keine JS-Seitenfehler. | PASS |
| UPD-04 | Erste Testvariante ohne `controllerchange` prüfte Manifest allein und lud zu früh den Altstand (Font-Assertion FAIL). Testharness korrigiert, keine Produktänderung; erfolgreicher korrigierter Lauf und erneut erfolgreicher Lauf mit versioniertem Testskript. Update ist asynchron, nicht sofort bei Serverwechsel aktiv. | PASS (nach korrekter Aktivierungswartebedingung) |
| UPD-05 | Echte Homescreen-Installation, Android-Update/Nutzerverhalten bei unterbrochener Netzverbindung, ältere Browser, weitere Cache-/Origin-Szenarien | UNTESTED |

Keine Zusicherung, dass die bestehenden Backup-Pfade sicher sind; das Update hat das Schema nicht geändert. Neue Backupformate oder Migrationen benötigen separate Roundtrip-/Rollback-Tests. Der Desktop-Browser-Nachweis ersetzt keine reale Android-Gerätefreigabe. Die Nutzerentscheidung erlaubt weiteres Arbeiten an getrennten Risiken ohne zwingenden Gerätetest.

## Etappe 1.3b – lokale PWA-Assets und Font

Basis `4976faafdfe3e66e730e297d1483453bea844f99`, 2027-01-01. Neu: Fontsource-Paket `@fontsource-variable/plus-jakarta-sans@6.0.2` (OFL-1.1, Original-Lizenz aus Paket in `public/licenses/plus-jakarta-sans-OFL.txt`; exakt gepinnter Lockfile-Integritätswert). App-Icon-SVG aus vorhandenem Header-Mark in `src/App.tsx`, PNG-Raster via isoliertem Chromium (192, 512 und 180 CSS-px, RGB). Vollflächiger Hintergrund; Ring und Planet innerhalb zentraler Maskable-Sicherheitszone. Keine UI-/DB-Logik geändert.

| Test | Beleg / Ergebnis | Status |
|---|---|---|
| ASSET-01 | Paketdiff: lediglich Fontsource 6.0.2 neu, keine sonstigen Paket-Auflösungen geändert; `npm run lint`, Exit 0 | PASS |
| ASSET-02 | `npm run build`, Exit 0; keine frühere CSS-Importwarnung; weiterhin Chunk >500 kB. PWA 18 eindeutige Precache-Treffer, 1306.10 KiB. JS 1070.95 kB (gzip 318.85), CSS 123.76 kB (gzip 22.16); 8 WOFF2-Dateien (ca. 142 kB), weitere kleine Font-Subsets eingebettet | PASS |
| ASSET-03 | `npm run test:pwa`: PNG-Magic/Dimensionen, Manifest-Purpose, Favicon/Apple-/Lizenzdatei, Font-/JS-/CSS-Precache, keine externen Google-Font-URLs, keine doppelten Einträge | PASS |
| ASSET-04 | Browser-Preview 127.0.0.1:4173, isoliertes Profil, Chromium 158.0.8127.0 (Playwright, Testbrowser außerhalb Projektdeps), 360×800 CSS-px, Touch/mobile emuliert, DPR 2. UI Orbit und Profil, Testdeck über UI, kein horizontaler Overflow, SW kontrolliert Seite, lokaler Font bereit. | PASS (Desktop-Browser-Emulation) |
| ASSET-05 | Selber Browser: `context.set_offline(True)`, Reload; Testdeck und lokale Schrift vorhanden, `navigator.onLine=false`; Online-Rückkehr/Reload Testdeck erhalten. 0 externe HTTP-Anfragen, 0 JS-Seitenfehler im getesteten Ablauf, 8 unterschiedliche Font-Requests inkl. Cache-Fetches | PASS (Smoke, keine Android-Freigabe) |
| ASSET-06 | Echte Installation, Start vom Android-Homescreen, langsame/ältere Hardware, Update-Migration und längere Laufzeit | UNTESTED |

Die vorher fehlende Browser-Binary wurde für Testzwecke separat bereitgestellt, nicht als App-Abhängigkeit. Echter Geräte-/Leistungstest und vollständige Lern-/Backup-Regression bleiben offen. Precache wächst durch lokale Assets; dies ist eine bewusste Offline-Funktionsverbesserung, keine Performance-Messung.

## Etappe 1.3a – Client-Build-Vertrauensgrenze

Basis `e3dfb15bbcc6e1658822b1cc18dd917f340942b9`, 2027-01-01, gleiche Linux-/Node-/npm-Umgebung. Kein realer API-Key verwendet. Statische Quelle: keine `GEMINI_API_KEY`, `@google/genai` oder `import.meta.env`-Nutzung in `src/`; nur die frühere Vite-Define-Konfiguration. Schutz bestehender Origin, PWA-Optionen, Quell- und Datenmodelle; Abhängigkeiten unverändert.

| Test | Beleg / Ergebnis | Status |
|---|---|---|
| KEY-01 | `npm run lint`, Exit 0 | PASS |
| KEY-02 | `GEMINI_API_KEY=VOKAORBIT_DUMMY_ONLY_1_3A_20270101 npm run build`, Exit 0; `grep -R -F` sucht Sentinel-Verwendung in `dist`: nicht vorhanden | PASS |
| KEY-03 | `resolveConfig({}, 'build')` unter Dummy-Env: kein `GEMINI_API_KEY`-Define vorhanden | PASS |
| KEY-04 | JS/CSS-Build-Assets unverändert gegenüber 1.2 (`index-CK_TFtsY.js`, `index-CyjrZhih.css`); bestehende Warnungen Chunk-Größe/Fontextern weiterhin offen | PASS (Build-Namen, keine Gerätefreigabe) |

Kein Security-Volltest oder Nachweis eines früheren Leaks. Paket `@google/genai` bleibt vorerst unverändert; unbenutzte Abhängigkeiten in späterer gezielter Analyse prüfen.

## Etappe 1.2 – Dokumentationskonsolidierung

Datum: 2027-01-01. Geprüfte Ausgangsbasis `6668db18f521a16446ccf5038dbbeae2eb34deba`; Git-Tree `0feec0cf23ce34dd453ccd74aed00f1b4843a830`. Keine Runtimeänderung geplant. V4-Standard, Schwerpunkt M01/M02/M09/M10/M12. Tests mit Node 24.24.0, npm 11.21.3 in Linux-Umgebung.

| Test | Soll / tatsächlich geprüft | Status |
|---|---|---|
| DOC-01 | Vor Änderung lokaler Git-Tree exakt gleich Remote-Ausgangs-Tree (`git write-tree`) | PASS |
| DOC-02 | Ausschließlich README/CONTEXT und neue ROADMAP/CHANGELOG/TESTREPORT; Quellcode, Konfiguration, Assets und Lockfile unverändert. Tree-Diff gegen Ausgangsbasis. | PASS |
| DOC-03 | Verlinkte lokale Dateien existieren, alle ursprünglichen Markdown- und extensionlosen Konzept-/Bugdateien über Roadmap erreichbar; Befund-IDs VO-001–025 eindeutig/durchgängig. | PASS |
| DOC-04 | `git diff --check` ohne Whitespace-Fehler, `npm run lint` und `npm run build` wiederholt. | PASS |
| DOC-05 | Keine Wiederholung von ungeprüften Offline-/FSRS-/Backend-Behauptungen im aktiven Kontext bzw. README. Statischer Abgleich mit `fsrs.ts`, `storage-local.ts`, `vite.config.ts` und Paketdateien. | PASS (CODE/DOC) |
| DOC-06 | Arbeitsablauf auf realem Gerät und Lernregression. Keine Änderung in 1.2; offene Abnahme aus 1.1 bleibt bestehen. | UNTESTED |

### Abgleich der 18 historischen QA-IDs

Quelle: [historischer QA-Bericht](VokaOrbit%E2%80%93QA_%26_Code-Analyse_Report.md) (Mai 2026 laut Dokument). Prüfung am Code der Etappe 1.1/1.2: **Korrektur erkennbar** = alter konkreter Codepfad ist verändert, keine fachliche Laufzeitfreigabe. **Teilweise/offen** = Restproblem oder neuer Beleg; aktiver VO-Befund in ROADMAP. Die früheren vorgeschlagenen Fixes werden nicht ungeprüft erneut angewendet.

| Alt-ID | Gegenwärtiger statischer Befund (Datei/Symbol) | Einordnung / Nacharbeit |
|---|---|---|
| 01 | `DeckScreen.handleDeleteDeck` holt cardIds vor Löschung und löscht Quiz-Reviews; Cloze fehlt, keine Transaktion | Teilweise → VO-009 |
| 02 | `useSettings` enthält funktionale Updater, aber mehrere getrennte Instanzen und Rückgabe aus Updater problematisch | Teilweise → VO-010 |
| 03 | `useStats` zählt eindeutige `cardId` und begrenzt newCards auf >=0; Due/Overdue zählen Records | Teilweise → VO-012 |
| 04 | `LearnScreen.gradeTimerRef` Cleanup vorhanden; Review wird nach 850 ms geschrieben, bei frühem Unmount kann Bewertung fehlen | Teilweise → VO-011 |
| 05 | `DeckScreen`/`CardManagementScreen` nutzen Confirm-Modals; `StatsScreen` Reset verwendet native confirm | Teilweise → VO-019; Android-Verhalten nicht gemessen |
| 06 | `useSession.submitReview` verschiebt Grade 1 ans Session-Ende; Begrenzung/Neustart/Fälligkeit noch prüfen | Teilweise → VO-013 |
| 07 | `restoreBackup` IDB-Transaktion für vier Tabellen vorhanden; Cloze fehlt, Settings außerhalb Transaktion | Teilweise → VO-006/008 |
| 08 | `useStats` bildet neueste Reviews je Karte für Learning/Review | Korrektur erkennbar → VO-012 weiterhin Gesamtstatistik testen |
| 09 | `audio.getContext` wartet auf `audioCtx.resume()` | Korrektur erkennbar; Gerätesound und Ressourcen in Etappe 7 prüfen |
| 10 | `useSession.loadSession` try/catch/finally vorhanden; Quiz/Cloze-Hooks ohne entsprechenden Fehlerpfad | Teilweise → VO-025 |
| 11 | `getDistractors` Fisher-Yates; `useQuizSession` mischt Optionen noch per zufälligem Comparator | Teilweise → VO-015 |
| 12 | `CardManagementScreen` nutzt `useState<Card | null>` | Korrektur erkennbar; Edit-/Persistenztest offen |
| 13 | `LearnScreen.StatCount` setzt Anzeige bei value=0 zurück | Korrektur erkennbar; Timer-/Device-Test später |
| 14 | `QuizScreen.handleRestart` leert History explizit | Korrektur erkennbar; wiederholte Sessions in VO-015 prüfen |
| 15 | `isValidBackup` prüft vier Arrays; keine vollständige Einzelobjekt-/Schema-/Referenz-/Settings-Validierung | Teilweise → VO-008 |
| 16 | `getDueCards` fragt relevante IDs per `anyOf`, nicht alle Reviews; weitere Statistik-/Quiz-/Cloze-Queries profilieren | Korrektur erkennbar → VO-022 |
| 17 | `getLevelData` begrenzt XP nach unten und Schleife bei Level 999; nicht-finite Werte/inkonsistente XP bei Import separat prüfen | Teilweise → VO-008/010 |
| 18 | `TextImport` begrenzt Preview auf 500 Karten, aber erst nach Parsing kompletter Eingabe; leere Felder/Längen nicht geprüft | Teilweise → VO-018 |

Diese 18 Zuordnungen sind statische Codeprüfung der konkret gemeldeten Ursachen; keine vollständige App-, Security-, UI- oder Modul-Vollprüfung.

## Etappe 1.1 – übernommene technische Nachweise

Commit `6668db18f521a16446ccf5038dbbeae2eb34deba` / 2027-01-01. Node 24.24.0, npm 11.21.3, Vite 6.4.6. Runtime- und Abhängigkeitsbaum bleiben in 1.2 unverändert; vorherige HTTP-/Install-Belege gelten für dieselben betreffenden Dateien. Noch keine Android-/Browser-Abnahme.

| Test | Befehl / Ergebnis | Status |
|---|---|---|
| BASE-01 | `npm ci --no-audit --no-fund`: 620 Pakete; Lock-SHA256 unverändert `98e30a93aea06c4056643814c5a854f413b15cf84228aebec7ffefb88610e853` | PASS |
| BASE-02 | `npm run lint` (tsc --noEmit), Exit 0; im Altstand fehlten React-Typen, nach Installation redundanter Launch-Vergleich korrigiert | PASS |
| BASE-03 | `npm run build`, Exit 0; PWA-Dateien generiert | PASS |
| BASE-04 | `npm run dev -- --host 127.0.0.1 --strictPort`; Vite ready, HTTP-Index mit `/src/main.tsx` | PASS (HTTP) |
| BASE-05 | `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`; HTML, JS, CSS, Manifest, SW-Registrierung HTTP 200 | PASS (HTTP) |
| BASE-06 | Playwright-Smoke-Test blockiert: lokales Chromium-Binary fehlt | BLOCKED |
| BASE-07 | S23, schwächere Android-Geräte, S26, echter Offline-/Update-/Daten-Roundtrip | UNTESTED |

Produktionsbuild 1.1: JS 1070.95 kB (gzip 318.85 kB), CSS 115.14 kB (gzip 18.00 kB); Warnung Chunk >500 kB, CSS-Import-Reihenfolge (Google-Font). npm warnte zu veralteten transitiven Paketen und Install-Scripts. Kein Security-Audit durchgeführt; keine Performance-/Offline-Freigabe.

## Nächste praktische Abnahme (offen)

Nur in separatem Testprofil/Origin, nicht mit echten Lerndaten. Keine Browserdaten löschen. Diese Schritte sind Testvorschläge; Resultate nach Test separat dokumentieren.

- MOB-01 S23/Chrome: Start und Orbit, Profil, Einstellungen, Wechsel Orbit/Train/Stats, Rücknavigation; keine überdeckten Bedienelemente bei 360 CSS-px, kein weißer/leerer Screen.
- MOB-02 temporäres Deck und einfache Testkarten anlegen; Textimport-Vorschau, Karteikarten-Review, Quiz/Cloze soweit verfügbar; danach Reload und Daten zählen (bekannte Abbruch-/Backup-Risiken separat).
- PWA-01 nach Etappe 1.3: Installation, passende Icons, Offline-Reopen, Online-Update, gleicher Origin, Daten erhalten; getrennt von Dev-Server prüfen. Netzwerk- und Font-Fallback, keine Schlüssel im Client.
- DAT-01 nach Etappe 2: synthetische Fixtures incl. Reviews aller drei Modi; vollständiger Export, Restore, v1/v2, fehlerhafte Struktur und zweimal identischer Merge, kein Datenverlust und keine falsche Zuordnung.
- PERF-01 nach Messplanung: identischer Build/Workload, S23 und konkrete schwächere Hardware (TBD), Framezeit p95 und Startzeit, 60s Lernfluss, Speichertrend und Sichtbarkeit; Zielwerte aus CONTEXT, noch keine Messung.
