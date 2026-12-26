// DOMVAR KI: Belege und Zählerfotos auslesen, Kategorien vorschlagen, Fragen beantworten. Der Anthropic-Schlüssel bleibt hier auf dem Server.
import { createClient } from "npm:@supabase/supabase-js@2";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

const ORIGINS = ["https://domvar.de", "https://www.domvar.de", "https://app.domvar.de", "https://domvar.netlify.app", "https://kontor-vermietung.netlify.app", "http://localhost:8765", "capacitor://localhost", "ionic://localhost"];
const MODEL = Deno.env.get("DOMVAR_AI_MODEL") ?? "claude-sonnet-5-5";
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, o: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(o), "Content-Type": "application/json" } });

const KATS = ["Grundsteuer","Wasserversorgung","Entwässerung","Heizung","Warmwasser","Aufzug","Straßenreinigung","Müllbeseitigung","Gebäudereinigung","Gartenpflege","Allgemeinstrom","Schornsteinfeger","Gebäudeversicherung","Hauswart","Kabel/Antenne","Wartung (Rauchmelder u. a.)","Sonstige Betriebskosten","Instandhaltung","Verwaltung","Hausgeld (WEG)","Zinsen/Finanzierung","Bankgebühren","Anschaffung","Sonstige Ausgabe"];

async function claude(key: string, system: string, messages: unknown[], max_tokens: number) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens, system, messages }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message ?? `Anthropic ${r.status}`);
  return { text: (j.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n"), usage: j.usage, stop: j.stop_reason };
}
const jsonOf = (t: string) => { const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; };

Deno.serve(async (req) => {
  const o = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(o) });
  if (req.method !== "POST") return json({ error: "method" }, 405, o);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "not_configured" }, 503, o);

  const auth = req.headers.get("Authorization") ?? "";
  let pub = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!pub) { try { const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}"); pub = k.default ?? Object.values(k)[0] ?? ""; } catch { /* leer */ } }
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, pub, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: "auth" }, 401, o);
  const { data: mem } = await sb.from("account_members").select("account_id").eq("user_id", u.user.id).limit(1);
  const acc = mem?.[0]?.account_id;
  if (!acc) return json({ error: "no_account" }, 403, o);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, o); }

  try {
    if (body.action === "beleg") {
      const path = String(body.path ?? "");
      if (!path.startsWith(acc + "/")) return json({ error: "forbidden" }, 403, o);
      const { data: file, error } = await sb.storage.from("documents").download(path);
      if (error || !file) return json({ error: "file" }, 404, o);
      const buf = new Uint8Array(await file.arrayBuffer());
      const mime = file.type || (path.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
      if (mime !== "application/pdf" && buf.length > 5 * 1024 * 1024) return json({ error: "too_big" }, 413, o);
      const b64 = encodeBase64(buf);
      const block = mime === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } }
        : { type: "image", source: { type: "base64", media_type: mime, data: b64 } };
      const objekte = Array.isArray(body.objekte) ? body.objekte.slice(0, 50) : [];
      const system = "Du liest Rechnungen und Quittungen für eine Vermieter-Software aus. Antworte ausschließlich mit einem JSON-Objekt, ohne Erklärtext.";
      const prompt = `Lies diesen Beleg aus. Gib JSON mit genau diesen Feldern zurück:
{"datum":"JJJJ-MM-TT (Rechnungsdatum)","betrag":Bruttobetrag als Zahl,"netto":Zahl oder null,"ust":Umsatzsteuerbetrag als Zahl oder null,"lieferant":"Firma kurz","rechnungsnr":"oder leer","leistung":"was wurde geleistet, max. 8 Wörter","zeitraum":"Leistungszeitraum oder leer","kategorie":"eine aus der Liste","objekt_id":"ID aus der Objektliste, wenn die Leistungsadresse passt, sonst leer","sicher":true oder false}
Kategorien: ${KATS.join(", ")}
Objekte (ID: Name, Adresse): ${objekte.map((x: any) => `${x.id}: ${x.name}, ${x.adresse}`).join(" | ") || "keine"}
Regeln: Reparaturen und Handwerkerarbeiten sind Instandhaltung. Laufende Gartenpflege ist Gartenpflege, Neuanlage ist Anschaffung. Reinigung von Treppenhaus und Gemeinschaftsflächen ist Gebäudereinigung. "sicher" ist false, wenn etwas unleserlich war oder geraten ist.`;
      const r = await claude(key, system, [{ role: "user", content: [block, { type: "text", text: prompt }] }], 3000);
      const d = jsonOf(r.text);
      if (!d) return json({ error: "parse", raw: r.text.slice(0, 300) }, 502, o);
      return json({ ok: true, data: d, usage: r.usage }, 200, o);
    }

    if (body.action === "zaehler") {
      const img = String(body.bild ?? "");
      const m = img.match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m) return json({ error: "bild" }, 400, o);
      if (m[3].length > 6_000_000) return json({ error: "too_big" }, 413, o);
      const zs = (Array.isArray(body.zaehler) ? body.zaehler : []).slice(0, 60);
      const system = "Du liest Fotos von Verbrauchszählern (Wasser, Strom, Gas, Wärme) für eine Vermieter-Software aus. Antworte ausschließlich mit einem JSON-Objekt.";
      const prompt = `Lies den Zähler auf dem Foto ab. Gib JSON zurück:
{"art":"Kaltwasser, Warmwasser, Strom, Gas oder Wärme","nummer":"Zählernummer wie aufgedruckt oder leer","stand":Zählerstand als Zahl mit Punkt als Dezimaltrenner,"einheit":"m³, kWh oder MWh","meter_id":"ID aus der Liste, wenn Nummer oder Art eindeutig passt, sonst leer","sicher":true oder false,"hinweis":"kurzer Hinweis auf Deutsch, wenn etwas unklar ist, sonst leer"}
Regeln: Bei Wasser- und Gaszählern zählen schwarze Ziffern als ganze Einheiten, rote Ziffern oder Rädchen sind Nachkommastellen. Bei Wärmemengenzählern den Energiewert (kWh oder MWh) nehmen, nicht Volumen oder Leistung. Bei Stromzählern mit mehreren Tarifen den Gesamtwert 1.8.0 nehmen. Ein Wert ist nur dann "sicher", wenn alle Ziffern klar lesbar sind.
Bekannte Zähler (ID: Art, Nummer, letzter Stand am Datum): ${zs.map((z: any) => `${z.id}: ${z.art}, ${z.nummer || "ohne Nummer"}, ${z.letzter ?? "?"} am ${z.datum ?? "?"}`).join(" | ") || "keine"}`;
      const r = await claude(key, system, [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: m[1], data: m[3] } }, { type: "text", text: prompt }] }], 1500);
      const d = jsonOf(r.text);
      if (!d) return json({ error: "parse", raw: r.text.slice(0, 300) }, 502, o);
      if (d.meter_id && !zs.some((z: any) => z.id === d.meter_id)) d.meter_id = "";
      return json({ ok: true, data: d, usage: r.usage }, 200, o);
    }

    if (body.action === "kat") {
      const text = String(body.text ?? "").slice(0, 300);
      if (!text) return json({ error: "empty" }, 400, o);
      const gewerbe = !!body.gewerbe;
      const system = "Du ordnest Ausgaben eines Vermieters in Deutschland einer Buchungskategorie zu, steuerlich korrekt. Antworte nur mit JSON.";
      const prompt = `Ausgabe: "${text}"${body.betrag ? ` (Betrag ${body.betrag} EUR)` : ""}${gewerbe ? " (Gewerbeobjekt)" : " (Wohnraum)"}
Kategorien: ${KATS.join(", ")}
Gib JSON zurück: {"kategorie":"eine aus der Liste","umlegbar":true oder false,"erklaerung":"1 bis 2 kurze Sätze auf Deutsch: warum diese Kategorie, ob auf Mieter umlegbar (Betriebskostenverordnung) und wie steuerlich (sofort absetzbar als Erhaltungsaufwand, Abschreibung bei Herstellung oder Anschaffung, Hinweis auf anschaffungsnahen Aufwand bei Kauf in den letzten 3 Jahren nur wenn passend). Keine langen Gedankenstriche.","rueckfrage":"kurze Rückfrage, wenn es von einer Unterscheidung abhängt (z. B. Reparatur oder Neuanlage), sonst leer"}
Regeln: Reparatur und Ersatz von Vorhandenem ist Instandhaltung. Etwas erstmals neu Hergestelltes oder Gekauftes ist Anschaffung. Laufende Pflege von Garten und Außenanlagen ist Gartenpflege. Bei Gewerbe ist umlegbar nur, was der Mietvertrag nennt, dann umlegbar false und das in der Erklärung sagen.`;
      const r = await claude(key, system, [{ role: "user", content: prompt }], 2000);
      const d = jsonOf(r.text);
      if (!d) return json({ error: "parse" }, 502, o);
      if (!KATS.includes(d.kategorie)) d.kategorie = "Sonstige Ausgabe";
      return json({ ok: true, data: d }, 200, o);
    }


    if (body.action === "umsaetze") {
      const bilder = (Array.isArray(body.bilder) ? body.bilder : []).slice(0, 8);
      const blocks: any[] = [];
      for (const b of bilder) { const m = String(b).match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/); if (!m) continue; if (m[3].length > 6_000_000) return json({ error: "too_big" }, 413, o); blocks.push({ type: "image", source: { type: "base64", media_type: m[1], data: m[3] } }); }
      if (!blocks.length) return json({ error: "bild" }, 400, o);
      const heute = String(body.heute ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
      const system = "Du liest Screenshots aus Banking-Apps (Umsatzlisten, Kontoauszüge) für eine Vermieter-Software aus. Antworte ausschließlich mit einem JSON-Objekt.";
      const prompt = `Lies alle Kontoumsätze aus diesen Screenshots. Heute ist ${heute}. Gib JSON zurück:
{"iban":"IBAN des eigenen Kontos, falls sichtbar, sonst leer","zeilen":[{"datum":"JJJJ-MM-TT","betrag":Zahl mit Vorzeichen (Eingang positiv, Abgang negativ),"name":"Auftraggeber bzw. Empfänger","zweck":"Verwendungszweck, soweit sichtbar","iban":"IBAN der Gegenseite, falls sichtbar, sonst leer"}],"hinweis":"kurz, falls etwas unklar oder abgeschnitten war, sonst leer"}
Regeln: Die Screenshots können sich überlappen. Jeden Umsatz nur einmal aufnehmen. Relative Angaben wie Heute, Gestern oder Wochentage in echte Daten umrechnen. Fehlt das Jahr, nimm das Jahr, das zum heutigen Datum passt (keine Daten in der Zukunft). Vorgemerkte Umsätze weglassen. Kontostände sind keine Umsätze. Erkennst du das Vorzeichen an Farbe oder Minuszeichen nicht sicher, nimm Abgang bei Lastschriften und Überweisungen, Eingang bei Gutschriften.`;
      const r = await claude(key, system, [{ role: "user", content: [...blocks, { type: "text", text: prompt }] }], 8000);
      const d = jsonOf(r.text);
      if (!d || !Array.isArray(d.zeilen)) return json({ error: "parse", raw: r.text.slice(0, 300) }, 502, o);
      return json({ ok: true, data: d, usage: r.usage }, 200, o);
    }

    if (body.action === "hvdoc") {
      const paths = (Array.isArray(body.paths) ? body.paths : [body.path]).filter((x: any) => typeof x === "string" && x.startsWith(acc + "/")).slice(0, 8);
      if (!paths.length) return json({ error: "forbidden" }, 403, o);
      const blocks: any[] = [];
      for (const path of paths) {
        const { data: file, error } = await sb.storage.from("documents").download(path);
        if (error || !file) return json({ error: "file" }, 404, o);
        const buf = new Uint8Array(await file.arrayBuffer());
        const mime = file.type || (path.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
        if (mime !== "application/pdf" && buf.length > 5 * 1024 * 1024) return json({ error: "too_big" }, 413, o);
        const b64 = encodeBase64(buf);
        blocks.push(mime === "application/pdf" ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } } : { type: "image", source: { type: "base64", media_type: mime, data: b64 } });
      }
      const objekte = (Array.isArray(body.objekte) ? body.objekte : []).slice(0, 60);
      const mieter = (Array.isArray(body.mieter) ? body.mieter : []).slice(0, 120);
      const verwalter = (Array.isArray(body.verwalter) ? body.verwalter : []).slice(0, 30);
      const system = "Du liest Unterlagen von Hausverwaltungen für eine Vermieter-Software in Deutschland aus: Hausgeldabrechnungen, Wirtschaftspläne, monatliche Abrechnungen der Mietverwaltung, Nebenkostenabrechnungen für Mieter und Rechnungen. Antworte ausschließlich mit einem JSON-Objekt.";
      const prompt = `Lies das Dokument (alle Seiten zusammen). Gib JSON zurück:
{"art":"hausgeldabrechnung, wirtschaftsplan, monatsabrechnung, nebenkostenabrechnung, rechnung oder sonstiges","verwalter":"Name der Verwaltung","verwalter_id":"ID aus der Liste oder leer","objekt_id":"ID aus der Objektliste, wenn Adresse oder Wohnung passt, sonst leer","jahr":Abrechnungsjahr als Zahl oder null,"monat":"JJJJ-MM bei Monatsabrechnung, sonst leer","datum":"JJJJ-MM-TT Dokumentdatum oder leer",
"positionen":[{"text":"Kostenart wie im Dokument","betrag":Anteil dieser Wohnung als Zahl,"kategorie":"eine aus der Liste","umlagefaehig":true oder false}],
"summe_gesamt":Zahl oder null,"summe_umlagefaehig":Zahl oder null,"hausgeld_monat":neues Hausgeld pro Monat oder null,"abrechnungsspitze":Nachzahlung an die Gemeinschaft positiv, Guthaben negativ, oder null,
"mieten":[{"mieter":"Name","lease_id":"ID aus der Mieterliste oder leer","betrag":eingegangene Miete als Zahl}],"gebuehren":Verwaltergebühr als Zahl oder null,"hausgeld_abzug":einbehaltenes Hausgeld als Zahl oder null,"sonstige_abzuege":[{"text":"...","betrag":Zahl}],"auszahlung":ausgezahlter Betrag oder null,
"mieter_ergebnisse":[{"mieter":"Name","lease_id":"ID oder leer","ergebnis":Guthaben des Mieters positiv, Nachzahlung des Mieters negativ}],
"rechnung":{"lieferant":"","betrag":null,"leistung":""},"sicher":true oder false,"hinweis":"1 bis 2 Sätze, was das Dokument ist und was der Vermieter tun sollte"}
Kategorien: ${KATS.join(", ")}
Regeln: Bei Hausgeldabrechnungen nur den Anteil der Wohnung des Eigentümers nehmen, nicht die Gesamtkosten der Gemeinschaft. Umlagefähig nach Betriebskostenverordnung sind z. B. Grundsteuer, Wasser, Abwasser, Heizung, Warmwasser, Aufzug, Straßenreinigung, Müll, Gebäudereinigung, Garten, Allgemeinstrom, Schornsteinfeger, Versicherung, Hauswart, Kabel. Nicht umlagefähig: Verwaltergebühr, Instandhaltungsrücklage, Reparaturen, Bankgebühren, Rechtskosten. Heizkosten aus einer Heizkostenabrechnung als Heizung bzw. Warmwasser.
Verwaltungen (ID: Name): ${verwalter.map((x: any) => `${x.id}: ${x.name}`).join(" | ") || "keine"}
Objekte (ID: Name, Adresse): ${objekte.map((x: any) => `${x.id}: ${x.name}, ${x.adresse}`).join(" | ") || "keine"}
Mieter (ID: Name, Objekt-ID): ${mieter.map((x: any) => `${x.id}: ${x.name}, ${x.objId}`).join(" | ") || "keine"}`;
      const r = await claude(key, system, [{ role: "user", content: [...blocks, { type: "text", text: prompt }] }], 8000);
      const d = jsonOf(r.text);
      if (!d) return json({ error: "parse", raw: r.text.slice(0, 300) }, 502, o);
      return json({ ok: true, data: d, usage: r.usage }, 200, o);
    }

    if (body.action === "erkennen") {
      const paths = (Array.isArray(body.paths) ? body.paths : [body.path]).filter((x: any) => typeof x === "string" && x.startsWith(acc + "/")).slice(0, 4);
      if (!paths.length) return json({ error: "forbidden" }, 403, o);
      const blocks: any[] = [];
      for (const path of paths) {
        const { data: file, error } = await sb.storage.from("documents").download(path);
        if (error || !file) return json({ error: "file" }, 404, o);
        const buf = new Uint8Array(await file.arrayBuffer());
        const mime = file.type || (path.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
        if (mime !== "application/pdf" && buf.length > 5 * 1024 * 1024) return json({ error: "too_big" }, 413, o);
        const b64 = encodeBase64(buf);
        blocks.push(mime === "application/pdf" ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } } : { type: "image", source: { type: "base64", media_type: mime, data: b64 } });
      }
      const objekte = (Array.isArray(body.objekte) ? body.objekte : []).slice(0, 60);
      const mieter = (Array.isArray(body.mieter) ? body.mieter : []).slice(0, 150);
      const kontakte = (Array.isArray(body.kontakte) ? body.kontakte : []).slice(0, 150);
      const heute = String(body.heute ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
      const DK = ["Mietvertrag", "Nachtrag", "Übergabeprotokoll", "Ausweis / Selbstauskunft", "Bonität / Schufa", "Korrespondenz", "Abrechnung", "Rechnung / Angebot", "Vertrag", "Versicherung", "Sonstiges"];
      const system = "Du sortierst Unterlagen für eine Vermieter-Software in Deutschland ein. Antworte ausschließlich mit einem JSON-Objekt, ohne Erklärtext.";
      const prompt = `Heute ist ${heute}. Sieh dir das Dokument an und ordne es ein. Gib JSON zurück:
{"art":"beleg, verwaltung oder dokument","titel":"kurzer Name, z. B. Rechnung Müller Sanitär oder Gebäudeversicherung Provinzial, max. 6 Wörter","dkat":"eine aus der Liste","objekt_id":"ID aus der Objektliste, wenn Adresse oder Wohnung passt, sonst leer","lease_id":"ID aus der Mieterliste, wenn das Dokument einen Mieter betrifft, sonst leer","kontakt_id":"ID aus der Kontaktliste, wenn das Dokument von oder zu diesem Kontakt ist, sonst leer",
"vertrag":null oder {"anbieter":"Firma","beginn":"JJJJ-MM-TT oder leer","ende":"JJJJ-MM-TT Ende der aktuellen Laufzeit oder leer","kuendigen_bis":"JJJJ-MM-TT letzter Tag, an dem die Kündigung beim Anbieter sein muss, oder leer","verlaengerung_monate":Zahl oder null,"betrag":Beitrag als Zahl oder null,"intervall":"monat, quartal, jahr oder leer"},
"sicher":true oder false,"hinweis":"ein kurzer Satz auf Deutsch, was das ist"}
Bedeutung von art: "beleg" ist eine Rechnung oder Quittung, die bezahlt wurde oder bezahlt werden muss (Handwerker, Versorger, Gebühren). "verwaltung" ist eine Hausgeldabrechnung, ein Wirtschaftsplan, eine Abrechnung der Hausverwaltung oder eine Nebenkostenabrechnung der Verwaltung. "dokument" ist alles andere: Mietvertrag, Nachtrag, Kündigung, Schreiben von oder an Mieter, Übergabeprotokoll, Selbstauskunft, Versicherungs-, Wartungs-, Strom-, Gas- oder Internetvertrag, Bescheid.
"vertrag" nur füllen, wenn es ein laufender Vertrag mit einem Dienstleister oder Versicherer ist (nicht bei Mietverträgen mit Mietern). kuendigen_bis aus Laufzeit und Kündigungsfrist ausrechnen (z. B. Ende 31.12., Frist 3 Monate, dann 30.09.). Liegt das Datum in der Vergangenheit und verlängert sich der Vertrag automatisch, nimm den nächsten Termin in der Zukunft. Ist nichts erkennbar, leer lassen. Nichts erfinden.
dkat-Liste: ${DK.join(", ")}
Objekte (ID: Name, Adresse): ${objekte.map((x: any) => `${x.id}: ${x.name}, ${x.adresse}`).join(" | ") || "keine"}
Mieter (ID: Name, Einheit, Objekt-ID): ${mieter.map((x: any) => `${x.id}: ${x.name}, ${x.einheit ?? ""}, ${x.objId}`).join(" | ") || "keine"}
Kontakte (ID: Name, Rolle): ${kontakte.map((x: any) => `${x.id}: ${x.name}, ${x.rolle ?? ""}`).join(" | ") || "keine"}`;
      const r = await claude(key, system, [{ role: "user", content: [...blocks, { type: "text", text: prompt }] }], 2000);
      const d = jsonOf(r.text);
      if (!d) return json({ error: "parse", raw: r.text.slice(0, 300) }, 502, o);
      if (!["beleg", "verwaltung", "dokument"].includes(d.art)) d.art = "dokument";
      if (!DK.includes(d.dkat)) d.dkat = "Sonstiges";
      if (d.objekt_id && !objekte.some((x: any) => x.id === d.objekt_id)) d.objekt_id = "";
      if (d.lease_id && !mieter.some((x: any) => x.id === d.lease_id)) d.lease_id = "";
      if (d.kontakt_id && !kontakte.some((x: any) => x.id === d.kontakt_id)) d.kontakt_id = "";
      return json({ ok: true, data: d, usage: r.usage }, 200, o);
    }

    if (body.action === "chat") {
      const kontext = String(body.kontext ?? "").slice(0, 120000);
      const verlauf = (Array.isArray(body.verlauf) ? body.verlauf : []).slice(-8)
        .filter((m: any) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m: any) => ({ role: m.role, content: m.content.slice(0, 4000) }));
      const frage = String(body.frage ?? "").slice(0, 2000);
      if (!frage) return json({ error: "empty" }, 400, o);
      const system = `Du bist "Frag DOMVAR", der Assistent einer Vermieter-Software. Du hilfst Vermietern in Deutschland, die keine Fachleute sind.
Antworte auf Deutsch, kurz, freundlich und verständlich. Keine langen Gedankenstriche, stattdessen Punkt, Komma oder Doppelpunkt.
Nutze die Daten unten. Rechne genau und nenne die Zahlen, auf die du dich stützt. Steht etwas nicht in den Daten, sag das ehrlich und sag, wo man es in DOMVAR einträgt.
Bei Steuer- oder Rechtsfragen erkläre die allgemeine Regel (z. B. Betriebskostenverordnung, BGB-Mietrecht) und empfiehl bei Einzelfällen kurz das Steuerbüro oder einen Anwalt.
Nenne bei Bedarf die passende DOMVAR-Seite: Übersicht, Termine, Finanzen, Belege, Objekte, Verträge, Kontakte, Buchungen, Kontoabgleich, Zähler, Nebenkostenabrechnung, Mietanpassung, Mietvertrag erstellen, Vorgänge, Daten, Mein Konto, Hilfe.

DATEN AUS DOMVAR (Stand heute):
${kontext}`;
      const r = await claude(key, system, [...verlauf, { role: "user", content: frage }], 6000);
      if (!r.text.trim()) return json({ error: "ai", message: "Leere Antwort (" + r.stop + ")" }, 502, o);
      return json({ ok: true, antwort: r.text, usage: r.usage }, 200, o);
    }
    return json({ error: "action" }, 400, o);
  } catch (e) {
    return json({ error: "ai", message: String((e as Error).message ?? e).slice(0, 300) }, 502, o);
  }
});
