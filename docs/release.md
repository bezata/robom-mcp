# Robom MCP · Sürüm / Veröffentlichung

## Türkçe

**Her npm yayınından önce VirusTotal taraması zorunlu.** Sürüm dosyaları VirusTotal ile paylaşılır. Arşivlere hiçbir zaman müşteri bilgisi, fatura, API anahtarı veya yerel profil ekleme.

1. Depoda **Settings → Secrets and variables → Actions** altında `VT_API_KEY` oluştur. [VirusTotal API anahtarı](https://www.virustotal.com/gui/my-apikey) yalnızca tarama adımında kullanılır.
2. **Actions → Release → Run workflow** ekranında `main` dalını seç. Hiçbir seçim yapmazsan dosyalar yalnızca derlenir. `scan_only` taramayı çalıştırır ve doğrulanmış arşivi yedi gün için `verified-npm` adıyla saklar. Yalnızca `github_only` seçildiğinde taramadan sonra sürüm etiketi ve GitHub Release oluşturulur. Bu seçenek ilk npm yayını için doğrulanmış arşivi hazırlar. Birden fazla seçenek işaretlersen yayın yapılmaz.
3. CI, Linux, macOS ve Windows’ta denetimleri çalıştırır. VirusTotal test edilen `dist/cli.js` dosyasını, beş platformun çalıştırılabilir dosyalarını ve beş `.mcpb` paketini tarar. SHA-256 değerleri eşleşince rapor bağlantıları ve rozet npm paketine girer. Oluşan `.tgz` ayrıca taranır. Eksik sonuç, zaman aşımı, şüpheli veya zararlı tespit yayını durdurur.
4. İlk yayında `verified-npm` içinden `npm.sha256` dosyasıyla doğrulanan arşivi yayımla. Sonraki otomatik yayınlar için npm’de [Trusted publishing](https://docs.npmjs.com/trusted-publishers/) ayarını `bezata/robom-mcp` ve `release.yml` için tanımla. Anahtarı depoya koyma.
5. Sürüm numarasıyla eşleşen `vX.Y.Z` etiketi, taramadan sonra GitHub Release oluşturur ve doğrulanan npm arşivini herkese açık yayımlar. `main` üzerinde yalnız `publish_npm` seçilirse aynı tarama GitHub Release olmadan çalışır ve npm yayını yapılır.

Rozet npm’deki son sürümün `docs/virustotal.json` dosyasından beslenir. npm sayfası on bir dosyanın rapor bağlantılarını gösterir. Son arşivin kendi özeti paketleme sonrasında hesaplandığı için on ikinci rapor, GitHub Actions özetinde ve etiketli sürümün notlarındadır.

GitHub ve npm arşivlerini indirdikten sonra SHA-256 değerlerini karşılaştır. İki arşiv aynıysa **Actions → MCP Registry** iş akışını `main` dalında, sürümün başına `v` eklemeden çalıştır. İş akışı etiket, paket kimliği, tarama raporları ve yayımlanan dosyaları denetler. Ardından GitHub OIDC ile kayıt yapar ve herkese açık kaydı yeniden okur. Glama’da depoyu eşitle ve derleme raporunu ayrı kontrol et. npm ve MCPB paketlerinde `PolyForm-Noncommercial-1.0.0` kimliğini ve `LICENSE.md` dosyasını doğrula.

## Deutsch

**Vor jeder Veröffentlichung auf npm ist eine VirusTotal-Prüfung erforderlich.** Die Dateien werden an VirusTotal übermittelt. Nimm keine Rechnungen, Kundendaten, API-Schlüssel oder lokalen Profile ins Paket auf.

1. Hinterlege den [VirusTotal-API-Schlüssel](https://www.virustotal.com/gui/my-apikey) als Actions-Secret `VT_API_KEY` in den Repository-Einstellungen.
2. Wähle **Actions → Release → Run workflow** auf `main`. Ohne Optionen werden die Dateien ausschließlich gebaut. `scan_only` führt die Prüfung aus und speichert das geprüfte Archiv sieben Tage als `verified-npm`. Wähle ausschließlich `github_only`, um das Tag und das GitHub Release nach der Prüfung zu erstellen. Das geprüfte Archiv steht dann für die erste npm-Veröffentlichung bereit. Bei mehreren aktivierten Optionen findet keine Veröffentlichung statt.
3. CI testet unter Linux, macOS und Windows. VirusTotal prüft `dist/cli.js`, fünf eigenständige Binärdateien und fünf MCPB-Pakete. Nach dem SHA-256-Abgleich werden die Berichte und das Badge eingefügt. Anschließend wird das fertige npm-Archiv separat geprüft. Unvollständige Ergebnisse, Zeitüberschreitungen, verdächtige oder schädliche Funde stoppen die Veröffentlichung.
4. Veröffentliche beim ersten Mal das mit `npm.sha256` geprüfte Archiv aus `verified-npm`. Richte für künftige Veröffentlichungen [Trusted publishing](https://docs.npmjs.com/trusted-publishers/) für `bezata/robom-mcp` und `release.yml` ein.
5. Ein zur Paketversion passendes Tag `vX.Y.Z` erstellt nach der Prüfung ein GitHub Release und veröffentlicht das geprüfte Paket auf npm. Für eine reine npm-Veröffentlichung wähle ausschließlich `publish_npm` auf `main`.

Das Badge verwendet `docs/virustotal.json` aus der neuesten npm-Version. Die npm-Seite enthält elf Berichte. Der Bericht zum fertigen Archiv steht in der Actions-Zusammenfassung und bei getaggten Versionen in den Release Notes.

Vergleiche die SHA-256-Werte der veröffentlichten Archive auf GitHub und npm. Führe bei Übereinstimmung **Actions → MCP Registry** auf `main` mit der Version ohne `v` aus. Der Workflow prüft Tag, Paketkennung, Berichte und Archive vor der Veröffentlichung per GitHub OIDC. Danach liest er den öffentlichen Eintrag erneut. Synchronisiere das Repository auf Glama und überprüfe dort den Build. Prüfe in den npm- und MCPB-Paketen die Kennung `PolyForm-Noncommercial-1.0.0` und die Datei `LICENSE.md`.

## Yerel prova / Lokaler Probelauf

Node.js 24 · Bun 1.4.5 · macOS/Linux · `zip` · `unzip` · `tar`

```sh
bun install --frozen-lockfile
bun run inventory
bun run check
bun run smoke
node scripts/release-pack.mjs
bun run bundle:mcpb
```

| Platform | Hedef / Ziel |
| --- | --- |
| macOS | `darwin-arm64`, `darwin-x64` |
| Linux | `linux-arm64`, `linux-x64` |
| Windows | `windows-x64` |

```sh
bun run bundle:mcpb windows-x64
unzip -l release/robom-mcp-windows-x64.mcpb
```
