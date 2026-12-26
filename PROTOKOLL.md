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
