# VokaOrbit – Entwicklungsverlauf

Keine Produktversion/Freigabe durch diese Etappen-ID. Der Git-Commit ist die genaue Codebasis; der getestete Stand ist in [TESTREPORT.md](TESTREPORT.md) dokumentiert.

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
