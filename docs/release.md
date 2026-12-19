# Robom MCP · Sürüm / Veröffentlichung

## Türkçe

**Depo özel. npm paketi yayımlandığında herkese açık olacak.** Sürümden önce arşivdeki belgeleri, beceri dosyalarını ve derlenmiş kodu gözden geçirin. Bu adımlarda Robom anahtarı gerekmez.

- **Prova** için GitHub Actions → Release → Run workflow ekranında iki kutuyu da boş bırakın. CI, Linux, macOS ve Windows üzerinde çalışır. npm arşivi ve beş platformun dosyaları yedi gün saklanır.
- **Yayın** için `package.json` sürümüyle eşleşen bir `vX.Y.Z` etiketi gönderin. Akış önce GitHub Release oluşturur, ardından doğrulanmış npm arşivini **herkese açık** olarak yayımlar. Sadece npm yayını için `main` üzerinde `publish_npm` seçeneği kullanılabilir.
- **VirusTotal** yalnızca elle başlatılan bir çalışmada `scan_mcpb` seçildiğinde beş MCPB arşivini dış servise gönderir. Bu seçenek `VT_API_KEY` gerektirir. Sonuçları yayından önce incelemek için taramayı ayrı bir provada yapın.

npm paket ayarlarındaki [Trusted publishing](https://docs.npmjs.com/trusted-publishers/) bölümünde GitHub Actions için `bezata/robom-mcp` deposunu ve `release.yml` dosyasını tanımlayın. Yeni yetkilendirmeyi iki gün içinde ilk başarılı yayınla doğrulayın. Akış OIDC kullanır. Özel depolarda npm kaynak doğrulama belgesi üretmez.

## Deutsch

**Das Repository ist privat. Das npm-Paket wird bei der Veröffentlichung öffentlich zugänglich.** Prüfen Sie vor der Veröffentlichung die Dokumentation, die Skill-Dateien und den gebündelten Code. Für diese Schritte benötigen Sie keinen Robom-Schlüssel.

- **Probelauf** unter GitHub Actions → Release → Run workflow mit beiden Optionen deaktiviert. CI prüft Linux, macOS und Windows. Die Artefakte bleiben sieben Tage verfügbar.
- **Veröffentlichung** durch Push eines Tags `vX.Y.Z`, das zur Version in `package.json` passt. Nach dem GitHub Release veröffentlicht der Workflow das geprüfte Archiv **öffentlich** auf npm. Für eine separate npm-Veröffentlichung auf `main` aktivieren Sie `publish_npm`.
- **VirusTotal** erhält die fünf MCPB-Archive ausschließlich bei einem manuellen Lauf mit `scan_mcpb`. Dafür wird `VT_API_KEY` benötigt. Starten Sie den Scan separat, um die Ergebnisse vor der Veröffentlichung zu prüfen.

Richten Sie in den npm-Paketeinstellungen unter [Trusted publishing](https://docs.npmjs.com/trusted-publishers/) GitHub Actions für `bezata/robom-mcp` und `release.yml` ein. Bestätigen Sie die Konfiguration innerhalb von zwei Tagen durch eine erfolgreiche Veröffentlichung. Der Workflow verwendet OIDC. Für private Repositories erstellt npm keinen Herkunftsnachweis.

## Yerel prova / Lokaler Probelauf

Node.js 24 · Bun 1.4.5 · macOS/Linux · `zip` · `unzip` · `tar`

```sh
bun install --frozen-lockfile
bun run check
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
