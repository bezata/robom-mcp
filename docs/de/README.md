# Robom MCP · Deutscher Leitfaden

[Startseite](../../README.md) · [Türkçe](../tr/README.md) · [Architektur auf Türkisch](../architecture.md) · [Werkzeuge](../tools.md)

**Beantrage zuerst den API-Zugang bei Robom Destek.** Sobald der Zugang freigeschaltet ist, richtest du die Verbindung einmal im Terminal ein. Danach arbeitest du im Chat. Im Normalbetrieb bestätigst du jeden Vorgang einzeln im Browser, auch eine Suche oder einen PDF-Download.

**Lizenzwechsel ab 0.3.0.** Die [PolyForm Noncommercial 1.0.0](../../LICENSE.md) erlaubt die nichtkommerzielle Nutzung. Die bisherige ausdrückliche Erlaubnis für Rechnungen aus bezahlter freiberuflicher Arbeit entfällt für diese Version. Gib bei der Weiterverteilung den Lizenztext oder den Link zur Lizenz und alle vorgeschriebenen Hinweise mit.

Du kannst das [Werkzeugverzeichnis auf Türkisch](../tools.md) vorab lesen. Um die Werkzeuge ohne Profil und API-Schlüssel aufzulisten, starte `npx -y robom-mcp@latest stdio` in einem MCP-Client. Für Rechnungen brauchst du die lokale Einrichtung.

## 1. Testzugang beantragen

Öffne im Robom-Portal **Destek & Yardım → Yeni Talep Oluştur**. Du kannst für deine Anfrage diesen türkischen Text verwenden.

> Merhaba, Robom MCP ile kendi faturalarımı yönetmek için test ortamında API erişimi istiyorum. API Erişimi menüsünü açabilir ve hesabımdaki modülü doğrulayabilir misiniz?

Damit bittest du um die Freischaltung der Testumgebung und um die Bestätigung deines Moduls. Wähle nach der Freischaltung im Inhaberkonto **Ayarlar → API Erişimi → API Anahtarı Oluştur → Test**. Prüfe die Adresse `https://api-sandbox.robom.com/v1` und bewahre Client ID und Client Secret sicher auf. [Robom kontaktieren](https://robom.com/iletisim/) · [API-Dokumentation](https://dev.robom.com/)

**Wenn du ein Secret im Chat geteilt hast, erneuere es vor der Einrichtung.** Halte den neuen Schlüssel aus Supportanfragen, Chats, Befehlszeilen und dem Repository heraus.

## 2. Clients verbinden

Du benötigst Node.js ab Version 24. Führe den folgenden Befehl aus oder wähle die Anleitung für den Quellcode.

```sh
npx robom-mcp@latest setup
```

**Aktualisieren** – Führe `npx robom-mcp@latest setup --clients-only --yes` aus und starte den Client neu. Der Installer aktualisiert den lokalen Starter. Profil und bestehende Einträge bleiben erhalten.

<details>
<summary>Aus dem Quellcode installieren · Bun und Node.js 24+</summary>

Wechsle in das Projektverzeichnis und führe die Befehle aus.

```sh
bun install --frozen-lockfile
bun run build
node dist/cli.js setup
```

Ersetze auch in den weiteren Befehlen `npx robom-mcp@latest` durch `node dist/cli.js`.

</details>

1. Vergib einen lokalen Namen für dein Konto. Prüfe bei der ersten Abfrage den tatsächlichen Namen in Robom.
2. Gib Client ID und Client Secret in die entsprechenden Eingabefelder ein. Die Eingabe des Secrets bleibt unsichtbar.
3. Wähle passend zu deinem Robom-Zugang `basic` für **Fatura Yönetimi** oder `advanced` für **Cari Hesap Takibi**.
4. Lege ein eigenes lokales Freigabepasswort mit 12 bis 256 Zeichen fest. Das verschlüsselte Profil liegt in `~/.robom-mcp/profile.enc`.
5. Prüfe die erkannten Clients, bestätige die Registrierung und starte deinen Client neu. Er startet den MCP-Server automatisch.

| Client | Erforderlicher Befehl |
| --- | --- |
| Codex | `codex` |
| Claude Code | `claude` |
| Gemini CLI | `gemini` |
| Antigravity | `agy` |

Die Einrichtung verwendet `mcp add` der installierten Clients. Bestehende Einträge namens `robom` bleiben erhalten. Je nach Client-Version erscheint der Freigabelink unterschiedlich. Mit `npx robom-mcp@latest setup --clients codex,agy` wählst du einzelne Clients. `--dry-run` zeigt eine Vorschau. `--clients-only` verschiebt die Profileinrichtung. `--yes` bestätigt nur die Registrierung der Clients.

<a href="https://bezata.github.io/robom-mcp/architecture.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/architecture-sm-de.png">
    <img src="../images/architecture-de.png" alt="Systemarchitektur">
  </picture>
</a>

[Systemarchitektur als HTML öffnen](https://bezata.github.io/robom-mcp/architecture.html#de)

Standard ist `sandbox`. Es ist jeweils ein Profil aktiv. Für den Livebetrieb prüfe den Produktionsschlüssel und die Adresse im Portal. Setze vor der Einrichtung `ROBOM_ENV=production`. Übernimm für `ROBOM_PRODUCTION_URL` genau die beim Produktionsschlüssel angezeigte Adresse. Unterstützt werden `https://api-live.robom.com/v1` und `https://api.robom.com/v1`. Ersetze das bestehende Profil mit `setup --replace-profile`.

## 3. Erste Abfrage freigeben

> Zeige mir mit `company.get` den Namen meines Robom-Kontos, das Modul und mein verbleibendes Guthaben.

1. Öffne den Link `http://127.0.0.1:…/review/…` aus dem Chat selbst **auf dem Rechner, auf dem MCP läuft**. Das Layout passt sich schmalen Fenstern an. Auf einem anderen Gerät verweist diese Adresse auf das andere Gerät selbst.
2. Gib das lokale Freigabepasswort ein. Prüfe auf der türkischen Seite Kontoname, Testumgebung, Vorgang und Daten. Lehne den Vorgang bei Abweichungen ab.
3. Mit der einmaligen Freigabe beginnt die Ausführung. Prüfe das Ergebnis im Chat. Das Schließen des Tabs macht einen gesendeten Auftrag nicht rückgängig.

Falls der Client nicht automatisch fortfährt, schreibe **„Hole das Ergebnis mit demselben Werkzeug, denselben Parametern und der erhaltenen `reviewId` ab.“** Der Status `approval_required` bedeutet, dass die Freigabe aussteht. Die `reviewId` dient nur zur Fortsetzung dieses Aufrufs. Für die Entscheidung hast du höchstens zwei Minuten. Nach Abschluss kannst du das Ergebnis innerhalb von zwei weiteren Minuten einmal abrufen. Schließe pro MCP-Prozess einen Vorgang ab, bevor du den nächsten beginnst.

<a href="https://bezata.github.io/robom-mcp/approval.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/approval-sm-de.png">
    <img src="../images/approval-de.png" alt="Freigabeablauf">
  </picture>
</a>

[Freigabeablauf als HTML öffnen](https://bezata.github.io/robom-mcp/approval.html#de)

## Rechnungen finden und herunterladen

> Liste die ersten zehn Ausgangsrechnungen aus Januar 2026 mit Nummer, Kunde, Betrag und Status auf. Warte mit den Details, bis ich eine Rechnung ausgewählt habe.

Beispieleingabe für `sales.list`. Für die nächste Seite übergibst du den Wert von `pages.next_cursor` als `cursor`, falls vorhanden. Im Normalbetrieb braucht jede Seite eine eigene Freigabe.

```json
{"issue_date_from":"2026-01-01","issue_date_to":"2026-01-31","limit":10}
```

Mit der Datensatz-ID liefert `sales.get` die Details und `sales.pdf` das PDF, sobald es verfügbar ist. Die Datei liegt unter `~/.robom-mcp/pdf/`. Der Chat erhält den Dateipfad. Die Profilverschlüsselung umfasst keine PDFs.

Für Eingangsrechnungen verwende `incoming.list`, `incoming.get` und `incoming.pdf`. Suche im Archiv separat mit `is_archived: true`. Bereits als Ausgabe verbuchte E-Rechnungen findest du über `expenses.list` mit `category: "einvoice"`. Verschiebe einen Beleg nur dann zu den Ausgaben, wenn du ihn tatsächlich verbuchen möchtest.

## Vom Entwurf zur ausgestellten Rechnung

> Prüfe zuerst den Kunden und die Artikel. Erstelle einen Entwurf für zwei Einheiten einer Dienstleistung zu je 550 TRY mit 20 % Mehrwertsteuer. Warte vor der Ausstellung auf meine Entscheidung.

Prüfe die IDs über `contacts.list` und `products.list` sowie den e-Fatura-Status des Empfängers über `taxpayers.lookup`. Im Beispiel für `sales.createDraft` im Modul `basic` sind die IDs fiktiv. Prüfe vorab Datum, Belegart und Beträge.

```json
{
  "body": {
    "customer_id": "42",
    "type": "e_archive",
    "issue_date": "2026-01-17",
    "currency": "TRY",
    "lines": [
      {"product_id":"9","quantity":"2","unit":"C62","unit_price":"550.00","vat_rate":20}
    ]
  }
}
```

- **Speichern** kann Kontakte oder Artikel ändern und Bestand reservieren. Im Modul `advanced` ist `body.payment.due_date` erforderlich. Wenn du ein Bankkonto angibst, kann Robom einen Zahlungseingang verbuchen. `sales.updateDraft` ersetzt alle Positionen. Ausgelassene Positionen werden gelöscht.
- **Prüfen** erfordert ein freigegebenes `sales.get` in derselben Sitzung. Bei einem geeigneten Entwurf ist der erhaltene `snapshot` höchstens zwei Minuten gültig. Die Vorschau sperrt den Entwurf in Robom nicht. Pausiere bei parallelen Änderungen und lade die Details nach der letzten Änderung erneut.
- **Ausstellen** erfordert im Normalbetrieb eine eigene Freigabe für `sales.issue` mit derselben `id` und dem aktuellen `snapshot`. Im Produktivbetrieb wird Guthaben verbraucht und die türkische Finanzverwaltung GİB benachrichtigt. Bei `formalizing` läuft die Verarbeitung noch. Prüfe den Status mit `sales.get`, bevor du weitere Schritte unternimmst.

## Gemeinsame Sitzung · 24 Stunden

> Zeige mir meine letzten Ausgangsrechnungen.

1. Stelle deine Anfrage direkt im Chat. Ohne aktive Sitzung zeigt der Agent beim ersten geeigneten Vorgang einen Freigabelink. Öffne ihn auf demselben Rechner, gib dein lokales Passwort ein und prüfe Firma und Umgebung.
2. Für eine gemeinsame Sitzung von **24 Stunden** bestätige die Risiken und wähle **Oturumu aç ve işlemi onayla**. Der erste Vorgang läuft mit dieser Freigabe. Alle lokalen Clients und neuen Chats desselben Benutzerkontos teilen die Sitzung. **Bir kez onayla** gibt nur den angezeigten Vorgang frei.
3. **Rechnungen ausstellen** (`sales.issue`) und **Eingangsrechnungen annehmen oder ablehnen** (`incoming.confirm`) erfordern jedes Mal Passwort und Freigabe. Prüfe den aktuellen Entwurf vor der Ausstellung mit `sales.get` im selben Chat.

Nach Ablauf erscheint die Auswahl beim nächsten geeigneten Vorgang erneut. Für eine separate oder kürzere Sitzung kannst du „Starte eine Robom-Sitzung für zwei Stunden“ sagen. Dazu ruft der Agent `session.start` auf. Die Dauer beträgt 1 bis 24 volle Stunden, standardmäßig 24 Stunden.

> [!WARNING]
> Die übrigen 54 API-Werkzeuge laufen ohne erneute Passworteingabe und Freigabe. Dazu gehören Stornierungen, das Löschen von Entwürfen sowie Ein- und Auszahlungen. Im Produktivbetrieb ändern sich echte Daten.

Mit **„Wann endet meine Robom-Sitzung?“** rufst du `session.status` auf. **„Beende die gemeinsame Robom-Sitzung“** ruft `session.stop` auf. Das Schließen des Chats beendet die Sitzung nicht. Sie verlängert sich nie automatisch. Ein Profilwechsel, das Ende des lokalen Sitzungsprozesses oder ein Neustart des Rechners beenden die Sitzung. HTTP-Clients haben keinen Zugriff. Dangerous Mode lässt sich während einer gemeinsamen Sitzung nicht starten.

[Gemeinsame Sitzung im Ablaufdiagramm](https://bezata.github.io/robom-mcp/session.html#de)

## Dangerous Mode · Zeitlich begrenzte automatische Freigabe

**Standardmäßig deaktiviert.** Wähle über `session.startDangerous` in der lokalen `stdio`-Verbindung die Umgebung des aktiven Profils (`sandbox` oder `production`) und eine Dauer von 1 bis 15 Minuten. Prüfe Konto, Umgebung und Dauer im Browser. Gib dein lokales Passwort ein, bestätige das Risiko per Kontrollkästchen und starte die Sitzung. Die Chatnachricht allein erteilt keine Freigabe.

> [!WARNING]
> Während dieser Zeit werden **alle Robom-Vorgänge aller Chats im selben MCP-Prozess** automatisch freigegeben. Die Aufgabe im Prompt begrenzt die Berechtigungen technisch nicht. Im Produktivbetrieb können echte Rechnungen ausgestellt, Meldungen an die GİB übermittelt, Guthaben verbraucht, Belege storniert, Daten gelöscht und Zahlungen verbucht werden.

### Start durch den Agenten

1. Öffne bei einer regulären Anfrage im [Freigabefenster](../images/agent-permission.png) den Abschnitt **Ajan izni · İsteğe bağlı**. Wähle die maximale Sitzungsdauer, aktiviere **Ajana tek kullanımlık izin ver** und bestätige mit **Onayla ve izin ver**.
2. Nach erfolgreichem Abschluss und Abruf des Ergebnisses ist die einmalige Erlaubnis verfügbar. Die automatische Freigabe ist noch ausgeschaltet. Nenne Aufgabe, Umgebung und Dauer ausdrücklich.

> Starte als Agent Dangerous Mode in der Umgebung sandbox für 3 Minuten. Erkläre mir vorher das Risiko. Liste ausschließlich die Ausgangsrechnungen dieses Monats auf. Beende die Sitzung nach Abschluss oder bei einem Fehler.

Der Agent kann `session.startDangerous` mit folgenden Angaben aufrufen. Für die Vorlage `robom-dangerous-mode` wird `minutes` als Zeichenfolge `"3"` übergeben.

```json
{"activation":"agent","environment":"sandbox","minutes":3,"task":"Liste die Ausgangsrechnungen dieses Monats auf."}
```

Die Erlaubnis gilt im selben Prozess und Profil **für den nächsten Werkzeugaufruf innerhalb von 15 Minuten**. Andere Chats im selben Prozess können sie ebenfalls verbrauchen. MCP kann die Herkunft einer Chatnachricht nicht prüfen. Erteile diese Erlaubnis nur einem vertrauenswürdigen Client.

Bei passender Umgebung und Dauer startet die Sitzung ohne weiteren Browserdialog. Eine falsche Umgebung oder eine zu lange Dauer führt zur Ablehnung. Ein anderer Vorgang verbraucht die Erlaubnis. Ohne gültige Erlaubnis ist die Freigabe im Browser erforderlich. `session.stopDangerous` widerruft auch eine ungenutzte Erlaubnis. Warte vor Beginn der Aufgabe auf `data.dangerousMode` mit dem Wert `true`.

### Selbst im Browser starten

> Starte Dangerous Mode in der Umgebung sandbox für 3 Minuten. Erkläre mir das Risiko und zeige mir den Freigabelink. Liste nach meiner Bestätigung ausschließlich die Ausgangsrechnungen dieses Monats auf. Beende die Sitzung danach oder bei einem Fehler mit `session.stopDangerous`.

Falls dein Client Prompts unterstützt, verwende `robom-dangerous-mode` mit `{"environment":"sandbox","minutes":"3","task":"Liste die Ausgangsrechnungen dieses Monats auf."}`. Für die Ausstellung bleibt eine aktuelle Vorschau über `sales.get` erforderlich.

Mit **„Beende Dangerous Mode“** kannst du jederzeit `session.stopDangerous` anfordern. Prüfe die Bestätigung. Die Freigabe endet bei Ablauf, Profilwechsel oder Beenden des MCP-Prozesses. Das Schließen des Browser-Tabs beendet die Sitzung nicht. Bereits gesendete Vorgänge werden nicht rückgängig gemacht. Bei HTTP ist immer eine Einzelfreigabe erforderlich.

## Alle Abläufe

[Ersteinrichtung](https://bezata.github.io/robom-mcp/setup.html#de) · [Systemarchitektur](https://bezata.github.io/robom-mcp/architecture.html#de) · [Einzelfreigabe](https://bezata.github.io/robom-mcp/approval.html#de) · [Rechnung finden und PDF herunterladen](https://bezata.github.io/robom-mcp/retrieval.html#de) · [Entwurf erstellen](https://bezata.github.io/robom-mcp/draft.html#de) · [Rechnung ausstellen](https://bezata.github.io/robom-mcp/issue.html#de) · [Eingangsrechnungen prüfen](https://bezata.github.io/robom-mcp/incoming.html#de) · [Zahlungseingänge prüfen](https://bezata.github.io/robom-mcp/collections.html#de) · [Veröffentlichung und VirusTotal-Prüfung](https://bezata.github.io/robom-mcp/release.html#de) · [Dangerous Mode starten und beenden](https://bezata.github.io/robom-mcp/dangerous.html#de)

<details>
<summary>Ersteinrichtung</summary>

[Ersteinrichtung · HTML ↗](https://bezata.github.io/robom-mcp/setup.html#de)

<a href="https://bezata.github.io/robom-mcp/setup.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/setup-sm-de.png">
    <img src="../images/setup-de.png" alt="Ersteinrichtung">
  </picture>
</a>

</details>

<details>
<summary>Rechnung finden und PDF herunterladen</summary>

[Rechnung finden und PDF herunterladen · HTML ↗](https://bezata.github.io/robom-mcp/retrieval.html#de)

<a href="https://bezata.github.io/robom-mcp/retrieval.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/retrieval-sm-de.png">
    <img src="../images/retrieval-de.png" alt="Rechnung finden und PDF herunterladen">
  </picture>
</a>

</details>

<details>
<summary>Entwurf erstellen</summary>

[Entwurf erstellen · HTML ↗](https://bezata.github.io/robom-mcp/draft.html#de)

<a href="https://bezata.github.io/robom-mcp/draft.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/draft-sm-de.png">
    <img src="../images/draft-de.png" alt="Entwurf erstellen">
  </picture>
</a>

</details>

<details>
<summary>Rechnung ausstellen</summary>

[Rechnung ausstellen · HTML ↗](https://bezata.github.io/robom-mcp/issue.html#de)

<a href="https://bezata.github.io/robom-mcp/issue.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/issue-sm-de.png">
    <img src="../images/issue-de.png" alt="Rechnung ausstellen">
  </picture>
</a>

</details>

<details>
<summary>Eingangsrechnungen prüfen</summary>

[Eingangsrechnungen prüfen · HTML ↗](https://bezata.github.io/robom-mcp/incoming.html#de)

<a href="https://bezata.github.io/robom-mcp/incoming.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/incoming-sm-de.png">
    <img src="../images/incoming-de.png" alt="Eingangsrechnungen prüfen">
  </picture>
</a>

</details>

<details>
<summary>Zahlungseingänge prüfen</summary>

[Zahlungseingänge prüfen · HTML ↗](https://bezata.github.io/robom-mcp/collections.html#de)

<a href="https://bezata.github.io/robom-mcp/collections.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/collections-sm-de.png">
    <img src="../images/collections-de.png" alt="Zahlungseingänge prüfen">
  </picture>
</a>

</details>

<details>
<summary>Veröffentlichung und VirusTotal-Prüfung</summary>

[Veröffentlichung und VirusTotal-Prüfung · HTML ↗](https://bezata.github.io/robom-mcp/release.html#de)

<a href="https://bezata.github.io/robom-mcp/release.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/release-sm-de.png">
    <img src="../images/release-de.png" alt="Veröffentlichung und VirusTotal-Prüfung">
  </picture>
</a>

</details>

<details>
<summary>Dangerous Mode starten und beenden</summary>

[Dangerous Mode starten und beenden · HTML ↗](https://bezata.github.io/robom-mcp/dangerous.html#de)

<a href="https://bezata.github.io/robom-mcp/dangerous.html#de">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/dangerous-sm-de.png">
    <img src="../images/dangerous-de.png" alt="Dangerous Mode starten und beenden">
  </picture>
</a>

</details>

## Fehler eingrenzen

| Beobachtung | Nächster Schritt |
| --- | --- |
| Robom fehlt im Client | `npx robom-mcp@latest doctor` prüft die lokale Registrierung und das Vorhandensein des Profils ohne Robom-Anfrage. Prüfe die CLI-Version und die Unterstützung für `mcp add`. |
| Codex bricht die Anfrage ab, bevor der Link erscheint | Standardmäßig erscheint der Link im Chat. Entferne gegebenenfalls `ROBOM_APPROVAL_DELIVERY=native` aus den Umgebungsvariablen des MCP-Servers und starte den Client neu. Die Freigaberichtlinie von Codex kann unverändert bleiben. |
| Link abgelaufen | Vor der Freigabe kannst du einen neuen Link anfordern. Nach der Freigabe prüfe zuerst das Ergebnis und den Datensatz im Robom-Portal. |
| Passwort vergessen oder Schlüssel erneuert | Erstelle das gemeinsam genutzte lokale Profil mit `npx robom-mcp@latest setup --replace-profile` neu. Starte die verbundenen Clients neu. |
| `403` | Prüfe den Robom-Fehlercode, die API-Berechtigung, das Abonnement und den Vertragsstatus. |
| `401` oder `429` | Prüfe die Zuordnung von Umgebung und Schlüssel. Schließe weitere Sitzungen mit demselben Schlüssel. Beachte bei zu vielen Anfragen die angegebene Wartezeit. |
| Schreibvorgang unterbrochen | Der Vorgang könnte bereits ausgeführt worden sein. Behalte die UUID des Entwurfs und prüfe Datensatz und Zahlung im Portal, bevor du es erneut versuchst. |

Dein KI-Client erhält die Ergebnisse freigegebener Vorgänge. Frage nur die benötigten Datensätze ab. Die [Architektur](../architecture.md) beschreibt die Produktionskonfiguration und die Sicherheitsgrenzen.

---

[GitHub · @bezata](https://github.com/bezata)
