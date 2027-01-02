# VokaOrbit – Entwicklungsverlauf

Keine Produktversion/Freigabe durch diese Etappen-ID. Der Git-Commit ist die genaue Codebasis; der getestete Stand ist in [TESTREPORT.md](TESTREPORT.md) dokumentiert.

## 2027-01-02 – Etappe 3c (Kandidat)
- Einheitlicher Statistik-Snapshot: neue, lernende und in Wiederholung befindliche Karten aus jeweils neuester klassischer Bewertung. Vergessene Karte in Lernphase, nicht stillschweigend gelernt. Offen = neu + aktuell fällig. Ø Bewertung aus aktuellen Grades statt vermeintlicher Erfolgsquote; Detailansicht auf aktive Decks begrenzt, inaktive Decks weiterhin einzeln sichtbar.
- Tagesziel zählt eindeutige vorhandene Karten mit heute datierter Bewertung über alle drei Modi, auch in deaktivierten Decks. Default 15 bleibt, Einstellung in Statistik (0 = deaktiviert). Nutzerszenario 20/7/13 als Test, Tagesziel kein Sitzungsdeckel. UTC passend zur bestehenden Streak-Datumsgrenze; Überfälligkeit weiterhin lokale Mitternacht.
- Eine transaktionale Leseabfrage pro Ansicht statt zwei zusätzlichen Review-Abfragen pro Deck; kompakte Maps, sichtbarer Minutentakt aus Zwischensnapshot. Keine neue Bibliothek, keine Migration, keine erdachte Verlaufshistorie; bereits gelöschte/überschriebene Daten nicht wiederherstellbar. Import kann heutige datierte Zeilen ergänzen.
- Sechs neue Pure-Tests, insgesamt 70. Geräte-/IDB-/UI-Abnahme weiterhin offen; keine Performance-Freigabe.

## 2027-01-02 – Etappe 3b.2 (Kandidat)
- Cloze speichert jede gelöste Zeile unmittelbar mit ihrem bisherigen Grade 4/2; grüner Erfolg erst nach Commit. Bei Fehler Retry nur für die entsprechende Zeile, bereits bestätigte Zeilen bleiben bestehen. 900 ms nur für Rundenwechsel, Load-Fehler statt hängendem Spinner.
- Hint-Bilanz enthält Einstieg, nur erfolgreich persistierte Kosten/Gutschriften, terminale Sperre und keine verzögerte Bilanz aus wechselndem Kartenstate. Wiederholte Orb-/Beispiel-Eingaben und späte Animationen gezielt abgefangen. Keine Bonus-/Kostenwert-Änderung, unzureichendes Guthaben beim Aufdecken lässt wie bisher keinen Abzug zu und erzwingt Nochmal, jetzt expliziter Hinweis.
- Fünf neue synthetische Tests, insgesamt 64; echte UI/IDB/Android weiterhin nicht abgenommen. Dreiergruppen (1–2 Restkarten), Sprachfilter/Heuristik, visuelle Hint-Korrekturen und Wiederanlauf bei Prozessabbruch bleiben offen.

## 2027-01-02 – Etappe 3b.1 (Kandidat)
- Bewertungsdaten in Learn/Quiz sofort speichern, erst nach bestätigtem Review XP/Streak und Feedback. Animationstimer dient nur zum Weiterblättern; synchroner Versuchs-Lock bis Abschluss der Präsentation. Erneute Anzeige derselben Karte setzt den Versuch zurück.
- Grade-XP und fälliger Streak-Bonus in einem Settings-Schreibvorgang; bisherige Beträge, UTC-Tage, Scheduler und Nochmal-Requeue unverändert. Kein negativer Kontostand; tatsächliche Grade-XP bei zu wenig Guthaben oder Storage-Fehler in Verlauf/Badge. Hint-Einstieg nur nach erfolgreichem Abzug.
- Fünf neue Pure-Tests, 59 kumulative Unit-Tests; Review/Settings liegen weiterhin in zwei Speichern. Prozessabbruch/Remount, Multi-Tab, echte UI/IDB sowie verbleibendes Hint-/Cloze-Verhalten offen. Keine Produktfreigabe.

## 2027-01-02 – Etappe 3a (Kandidat)
- Ein synchroner Settings-Store pro Dokument, alle UI-Instanzen lesen denselben Snapshot. Schreiben vor Veröffentlichung, XP-Abzug liefert tatsächlichen Erfolg; Level auch nach Abzug/Streak-Bonus aus XP abgeleitet.
- Bestehender LocalStorage-Key und Backupformat v3 bleiben; Teilsettings und unbekannte JSON-Felder erhalten, keine Schreiboperation beim Start. Defekte Daten werden nicht überschrieben; sichtbarer Speicherfehler. Bereits gespeicherte Fremdtab-Änderungen werden eingelesen, kein garantierter Mehrtab-Lock.
- Keine Änderung an XP-Beträgen, UTC-Tagesgrenze, SRS, täglichem Ziel oder Sessionlimit. XP-Feedback bei fehlgeschlagenem Schreiben und Reihenfolge Review/XP bleiben 3b.
- Zehn neue synthetische Settings-Tests; echte Browser-/IDB-/Geräteabnahme weiterhin offen. Keine neuen Abhängigkeiten oder DB-Schemata.

## 2027-01-01 – Etappe 2.2 (Kandidat; Laufzeitabnahme offen)
- Sichere gemeinsame Deck-/Kartenlöschung einschließlich aller Review-Modi, transaktionale Kartenanlage und Review-Parent-Check; Fehlertexte und Schutz vor Doppeltaps in betroffenen Modalen. Kein Schemawechsel.
- Manuelle strukturelle Datenprüfung unter Stats; trennt fehlendes Deck, fehlende Karte und abhängige Reviews. Keine automatische Korrektur oder Löschung von Altbeständen.
- 44 Unit-Tests, TypeScript, Build und statische PWA-Prüfung PASS. Reproduzierbares IndexedDB-Smoke-Skript ergänzt, mangels ausführbarem Chromium und lokalem Browserzugriff nicht ausgeführt. Kein echter Gerätetest.
- SRS-Fachdokument vollständig gelesen, Tagesziel/Sessionlimit und Abbruchregeln für Etappen 3/4 kritisch eingeordnet.

## 2027-01-01 – Etappe 2.1c (Kandidat)
- Transaktionaler Merge mit exaktem Inhaltsvergleich, eindeutiger Ergänzung aller drei Review-Modi, Mehrfachimport ohne neue Kopien im unveränderten Datenstand. Mehrdeutige Deck-/Kartenidentitäten und widersprüchliche Review-Zeitpunkte bleiben getrennt. Keine Alt-Duplikate gelöscht, keine globale ID-Migration.
- Neue und übersprungene Datensätze im UI getrennt gemeldet; Bulk-Writes, Schutzgrenze für zusammengeführten Datensatzumfang. Keine DB-/Paket-Version geändert.
- Fälligkeit, aktuelle Review-Auswahl bei Schreibvorgängen und Statistikdetails verwenden neuesten Review nach Zeit (ID als deterministischer Tie-Breaker); kein Wechsel des SRS-Modells, keine Änderung der Session-/XP-Regeln.
- Historische Ideen und Strategiedokumente kritisch begonnen; Originale unverändert, Quelle und Vertiefungsplan in KONZEPTPRUEFUNG.md. Kein Telegram-/Cloudzwang und keine unbestätigten Marktbehauptungen übernommen.

## 2027-01-01 – Etappen 2.1a+b (Kandidat)
- Backupformat v3: alle fünf Tabellen und Einstellungen, strikte gemeinsame Prüfung vor Export/Import; bekannte v1/v2-Formen lesbar, fehlende Legacy-Reviews explizit angezeigt.
- Restore ersetzt alle fünf Tabellen transaktional; Settings-Schreibfehler abortieren, bei nachträglichem IDB-Abbruch Settings-Kompensation. Kein DB-Schemawechsel, keine Paketänderung.
- Merge ebenfalls transaktional, alle Review-Modi erhalten neue Karten-IDs ohne Fallback. Duplikat-/Konfliktregeln noch offen; UI warnt vor Mehrfachimport.
- Mobile Vorschau, separate Löschbestätigung, gesperrte Doppelaktionen, Fehlerstatus, sofortiger Reload bei Restore; keine alte Vorschau nach ungültiger Dateiauswahl.
- 26 Formatprüfungen, reproduzierbarer Chromium-Integrationstest inkl. Fehlersimulation und 360-px-UI. Grenzen: 32 MiB/200.000 Datensätze, Alt-Orphans, parallele Tabs/Prozessabbruch und echte Android-Abnahme offen.

## 2027-01-01 – Etappe 1.3c (Kandidat)
- Reproduzierbaren optionalen Chromium-Update-Smoke-Test unter `scripts/pwa-update-smoke.py` ergänzt; keine neue App-Abhängigkeit, keine Änderungen an Runtime-/Schema-/Updatecode.
- Build 1.3a auf isolierter Loopback-Origin mit Testdeck und Fixture in allen drei Review-Tabellen gestartet; aktivierten neuen Worker 1.3b nach `controllerchange` abgewartet. Update, Online-Reload und Offline-Reload mit unveränderten fünf Tabellen und Settings nachgewiesen. Nicht mit echter Homescreen-Installation/Android- oder Performance-Freigabe gleichsetzen.
- Backup-Etappe vorgeplant: Formatänderung nicht als teilweise nicht importierbaren Export veröffentlichen; zunächst Vertrag/Fixtures, danach zusammenhängende Export-/Restore-Abnahme.

## 2027-01-01 – Etappe 1.3b (Kandidat)
- Fehlende App-Icons aus bestehendem Header-Logo abgeleitet (lokales SVG, 192/512 PNG und Apple-Touch 180); 512 mit vollflächigem Hintergrund/Maskable-Purpose. Deutsches Manifest und dunkler Splash-Hintergrund. Keine Designänderung innerhalb der Lernscreens beabsichtigt.
- Fontsource `@fontsource-variable/plus-jakarta-sans` exakt 6.0.2, normale/kursive variable Schrift lokal; OFL-1.1-Lizenz in `public/licenses/`. Keine anderen Abhängigkeitsversionen geändert; externer Google-Font und CSS-Importwarnung entfernt.
- Precache um WOFF2 und Icons/Lizenz ergänzt, Duplikate vermieden; statischer Test `npm run test:pwa` neu. Browser-Smoke 360×800: Testdeck über UI, Offline-Reload mit Font, kein externer HTTP-Request und kein Seitenfehler, Online-Rückkehr. Installation/Update und Android-Geräteabnahme nicht dadurch ersetzt.

## 2027-01-01 – Etappe 1.3a (Kandidat)
- Unbenutzte Vite-Definition für `process.env.GEMINI_API_KEY` und globales `loadEnv` entfernt; externe KI-Prompt-Workflows bleiben unverändert. Kein reales Secret geprüft/veröffentlicht. Keine Paket-, UI-, Datenbank- oder Origin-Änderung.
- Typprüfung, Build mit synthetischem Dummy-Wert, Prüfung der aufgelösten Vite-Konfiguration und Suche im Build bestanden. Nutzerfreigabe für weitere kohärente Etappen ohne zwingenden Gerätetest dokumentiert.

## 2027-01-01 – Etappe 1.2 (Kandidat)
- Aktuelles Backlog mit Befund-IDs VO-001 bis VO-025, Prioritäten, Fachquellen und Prüfbedingungen aufgebaut; bisherige Planungen und QA-Notizen bleiben unverändert.
- Alte 18 QA-Befunde gegen den heutigen Code eingeordnet; Teilkorrekturen nicht als vollständige Fehlerfreiheit bewertet.
- README korrigiert: Offline-First als Ziel statt bereits verifizierter vollständiger Offline-Funktion; eigener FSRS-ähnlicher Scheduler statt vollständigem FSRS. Datenbank und Startpfade erklärt.
- CONTEXT als kompakter Projektvertrag, TESTREPORT als Belegregister, ROADMAP als einziges aktives Backlog. Keine Runtime-/Abhängigkeits-/Schema-/Assetänderung. Basis: `6668db18f521a16446ccf5038dbbeae2eb34deba`.

## 2027-01-01 – Etappe 1.1
- Commit `6668db18f521a16446ccf5038dbbeae2eb34deba` auf `dev/etappe-1-1-start-build`.
- Vite-Start, React-19-Typen, `package-lock.json`, `.gitignore`, README, Kontext; nicht erreichbare Launch-Aktivbedingung in `App.tsx` als `false` ausgedrückt.
- `npm ci`, Typprüfung, Build, Dev/Preview HTTP erfolgreich. Browser-Render/Android/Offline nicht freigegeben. Keine bestehenden Runtime-Abhängigkeitsbereiche geändert.

## Übernahme
- Basis `main` / `998e2946c3e764bfc1b586b191053f53c2894a76`; 60 Dateien mit Git-Blob-Hashes geprüft.
- Nicht aus Code oder Test belegte historische Marktaussagen und alte Planungen sind als Referenz erhalten, nicht als aktuell implementiert bestätigt.
