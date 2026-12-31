# DOMVAR Protokoll

Ablage im Repo:
- App (iPhone-Huelle, Expo): Hauptordner
- Web-App domvar.de (Netlify-Projekt "kontor-vermietung", Upload per Zip): `web/`
- Supabase-Funktion kontor-ai (Projekt KONTOR): `supabase/functions/kontor-ai/` (andere Funktionen noch nicht im Repo)

## 15.12.2026
- Web: Hochladen mit KI-Erkennung (Beleg, Verwaltungsunterlage, Dokument mit Objekt/Mieter), Kündigungsfrage in den Terminen. kontor-ai Version 10 mit Aktion "erkennen".
- App 1.0.2 (Build 6): Teilen-Menü am iPhone, Commit 0983e2f. TestFlight (intern) und App Store zur Prüfung eingereicht; Apple-Rückfrage zum Geschäftsmodell beantwortet (kostenlos).

## 26.12.2026
- Web-Quellen und kontor-ai ins Repo übernommen. Stand entspricht dem Netlify-Deploy vom 15.12.2026.
- Sicherungszweig: sicherung-1.0.2

## 26.12.2026 (Nutzer gewinnen)
- Web: Ratgeber-Seiten fuer Google (ratgeber.html, nebenkostenabrechnung-erstellen.html, indexmiete-berechnen.html mit Rechner), sitemap.xml, robots.txt, Seitenbeschreibung fuer Suchmaschinen, Link "Ratgeber" auf dem Anmeldebildschirm.
- Web: iPhone-Safari zeigt Apple-Banner "In App Store laden"; Android-Browser zeigen ein eigenes Banner zu Google Play (30 Tage ausblendbar).
- Web: Bitte um Bewertung nach dem 3. erfolgreich gebuchten Umsatz, fruehestens 2 Tage nach dem ersten Start, hoechstens alle 120 Tage. Nur in der App (DOMVAR_APP.review).
- App 1.0.3: native Bewertungsabfrage (expo-store-review, Nachricht {t:'review'}).
- Build 1.0.3: iOS (7) und Android (3) aus Commit a5e44e8 gebaut. iOS automatisch an App Store Connect uebertragen, Version 1.0.3 angelegt (Build-Auswahl folgt nach Apple-Verarbeitung). Android-Datei muss Marcus in der Play Console hochladen.
- Web live auf Netlify (26.12.2026). domvar.de in Google Search Console bestaetigt (HTML-Datei googlebff2fb57a453e177.html, NICHT loeschen), Sitemap eingereicht (8 Seiten erkannt).
- OMR Reviews: Eintragung von DOMVAR beantragt (Kontakt hello@reisige.com).
- Sicherungszweig: sicherung-1.0.3, Bundle domvar-1.0.3.bundle an Marcus.

- 26.12.2026 16:50: iOS 1.0.3 (Build 7) in App Store Connect zur Pruefung eingereicht, Veroeffentlichung automatisch nach Freigabe. Android 1.0.3 (3): AAB wartet auf Upload durch Marcus.

## 27.12.2026
- Android-Absturz behoben (Play Console: ClassCastException in RNCWebViewManagerDelegate.setProperty, 1.0.1). Ursache: iOS-only WebView-Einstellungen (u. a. decelerationRate) wurden auch an Android uebergeben. Jetzt nur noch auf iOS.
- Version 1.0.4 (Android-Build ersetzt 1.0.3, das AAB 1.0.3 nicht mehr hochladen)

## 29.12.2026
- Kontoabgleich: neuer Bereich „Bankverbindungen“ unter den Konten. Pro Bank-Login alle Konten sichtbar (Name, IBAN, geladene Umsätze, ob in DOMVAR angelegt), per Haken auswählen, welche abgerufen werden, „Als Konto anlegen“, Freigabe-Datum, „Freigabe erneuern“, „Verbindung trennen“, „+ Bank verbinden“.

## 31.12.2026
- Android 1.0.4 (Versionscode 4, Commit 6d5084b) bei Google Play zur Pruefung eingereicht. Sicherungszweig sicherung-1.0.4, Bundle domvar-1.0.4.bundle
