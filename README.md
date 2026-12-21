<div align="center">

# Robom MCP

**Faturanı sohbette bul, taslağını incele ve resmileştirmeyi kendin onayla.**

[![Robom MCP · npm](https://img.shields.io/npm/v/robom-mcp?label=Robom%20MCP&logo=npm&logoColor=white&labelColor=181d27&color=175cd3)](https://www.npmjs.com/package/robom-mcp)
[![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28-175cd3?logo=modelcontextprotocol&logoColor=white&labelColor=181d27)](https://modelcontextprotocol.io/specification/2026-07-28)
[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-0c795f?logo=nodedotjs&logoColor=white&labelColor=181d27)](https://nodejs.org/)

[![56 API aracı](https://img.shields.io/badge/API%20ara%C3%A7lar%C4%B1-56-175cd3?labelColor=181d27)](docs/tool-inventory.json)
[![CI](https://img.shields.io/github/actions/workflow/status/bezata/robom-mcp/ci.yml?branch=main&event=push&label=CI&logo=githubactions&logoColor=white&labelColor=181d27)](https://github.com/bezata/robom-mcp/actions/workflows/ci.yml)
[![VirusTotal](https://img.shields.io/endpoint?url=https%3A%2F%2Funpkg.com%2Frobom-mcp%40latest%2Fdocs%2Fvirustotal.json)](https://www.npmjs.com/package/robom-mcp#virustotal)

Codex · Claude Code · Gemini CLI · Antigravity

[Türkçe kılavuz](docs/tr/README.md) · [Deutsch](docs/de/README.md) · [Mimari](docs/architecture.md) · [56 araç](docs/tool-inventory.json)

</div>

> “Ocak ayındaki satış faturalarımı listele. Birini seçtiğimde PDF’ini indir.”

Robom MCP, [Robom API v1](https://dev.robom.com/) ile çalışan bağımsız bir Model Context Protocol sunucusudur. İstemcin onu bilgisayarında otomatik başlatır. Terminali yalnızca kurulumda kullanırsın. **İlk uygun işlemde tarayıcıdan tek seferlik onay verebilir veya [24 saatlik ortak oturum](#ortak-oturum--24-saat) açabilirsin.**

## Bir kez kur

1. **Robom Destek’ten API erişimi iste.** Panelde **Destek & Yardım → Yeni Talep Oluştur** bölümünü aç. [Örnek talep metni](docs/tr/README.md#1-test-anahtarını-al) hazır.
2. Erişim açılınca **Ayarlar → API Erişimi** bölümünde bir **Test** anahtarı oluştur. Anahtarı yalnızca kurulum ekranına gir. Sohbette paylaştığın bir anahtar varsa önce yenile.
3. Node.js 24 veya üzeriyle kurulumu başlat.

```sh
npx robom-mcp@latest setup
```

**Güncelleme** için `npx robom-mcp@latest setup --clients-only --yes` çalıştır ve istemciyi yeniden başlat. Kurucu yerel sunucuyu yeniler. Profil ve mevcut istemci kayıtları korunur.

Kurulum, API bilgilerini ve yeni bir yerel onay parolasını ister. Yüklü `codex`, `claude`, `gemini` ve `agy` komutlarını bulur. Seçimini onayladığında eksik bağlantıları kullanıcı hesabına ekler. Mevcut `robom` kayıtlarını korur. İstemcini yeniden başlat ve **“Robom’da firma bilgilerimi ve kalan kontörü göster”** yaz.

<details>
<summary>Kurulumu önceden görmek veya istemci seçmek için</summary>

```sh
npx robom-mcp@latest setup --dry-run
npx robom-mcp@latest setup --clients codex,agy
```

`--clients-only` profil oluşturmayı erteler. `--yes` yalnızca kurulum sorusunu yanıtlar. Otomatik işlem onayını etkinleştirmez.

</details>

<details>
<summary>Depodan kurulum · Bun ve Node.js 24+</summary>

```sh
bun install --frozen-lockfile
bun run build
node dist/cli.js setup
```

</details>

### Test ve canlı ortam

Varsayılan ortam `sandbox`. Canlı kullanım için Robom panelinde canlı anahtarını ve adresi doğrula. Kurulumda `ROBOM_ENV=production` ile `ROBOM_PRODUCTION_URL` birlikte ayarlanır. Canlı anahtarın yanında gösterilen adresi aynen kullan. Desteklenen adresler `https://api-live.robom.com/v1` ve `https://api.robom.com/v1`. Aynı anda tek profil etkin olur. Mevcut profili değiştirmek için `setup --replace-profile` kullan. Sohbetten ortam değiştirilemez.

## Normal modda onay ekranı

Onay bağlantısı varsayılan olarak sohbette görünür. Bağlantıyı Robom MCP’nin çalıştığı bilgisayarda aç. Yerel parolanla işlem ayrıntılarını görüntüle. Ortamı, hesabı, alıcıyı ve tutarı kontrol et. **Bir kez onayla** seçildiğinde istek başlar. **Reddet** seçilirse veya karar süresi dolarsa Robom’a istek gitmez.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/approval-mobile.png">
    <img src="docs/images/approval-desktop.png" width="780" alt="Test ortamında örnek bir e-Arşiv taslağının alıcısı, KDV tutarı, genel toplamı ve tek seferlik onay düğmeleri">
  </picture>
</p>

<p align="center">
  <a href="docs/images/approval-mobile.png">Mobil görünüm</a> ·
  <a href="docs/images/approval-desktop.png">Masaüstü görünümü</a> ·
  <a href="https://bezata.github.io/robom-mcp/approval.html">Onay akışı · HTML</a>
</p>

Ekran görüntüsündeki bilgiler örnektir. Onay sayfası dar ekranlara uyarlanır ve yalnızca sunucunun çalıştığı cihazdan açılır. Bağlantı en fazla iki dakika geçerlidir.

## Faturalarla çalış

| Sohbette iste | Kullanılan araçlar |
| --- | --- |
| “Bu ayki satışlarımı bul ve seçtiğim faturanın PDF’ini kaydet.” | `sales.list` · `sales.get` · `sales.pdf` |
| “Gelen e-faturaları göster. Henüz kabul veya ret işlemi yapma.” | `incoming.list` · `incoming.get` |
| “Alıcının e-fatura mükellefiyetini kontrol et ve bir taslak hazırla.” | `taxpayers.lookup` · `sales.createDraft` |
| “Taslağı tekrar oku. Tutarı kontrol ettikten sonra resmileştirme onayımı iste.” | `sales.get` · `sales.issue` |
| “Bu faturaya işlenen tahsilatları listele.” | `collections.list` |

Taslak oluşturma ve resmileştirme ayrı işlemlerdir. `sales.issue` aynı faturanın son iki dakika içinde onaylanan önizlemesini gerektirir. Robom panelinde değişiklik yaptıysan taslağı yeniden oku. Canlı işlem kontör harcayabilir ve GİB’e bildirim yapabilir. Sonuç belirsizse tekrar göndermeden önce paneli kontrol et.

[12 alandaki 56 aracın](docs/tool-inventory.json) 37’si okuma, 19’u yazma işlemi yapar. Bunların 14’ü `advanced` modülü gerektirir. [Robom becerisi](skills/robom/SKILL.md) API erişimi ve fatura adımları için istemciye rehberlik eder.

Yerel `stdio` sunucusu ayrıca beş oturum aracı ve bir MCP istem şablonu sunar.

## Ortak oturum · 24 saat

> Son satış faturalarımı göster.

1. İstediğin işlemi doğrudan söyle. Ortak oturum açık değilse ilk uygun işlemde ajan sana bir onay bağlantısı gösterir. Bağlantıyı aynı bilgisayarda aç, yerel parolanı gir ve firma ile ortamı kontrol et.
2. Tüm yerel istemcilerde ve aynı kullanıcı hesabındaki yeni sohbetlerde **24 saat** geçerli bir oturum için risk kutusunu işaretle ve **Oturumu aç ve işlemi onayla** düğmesine bas. İlk işlem de bu onayla çalışır. **Bir kez onayla** yalnızca gösterilen işlemi çalıştırır.
3. **Faturayı resmileştirmek** (`sales.issue`) ve **gelen faturayı kabul veya reddetmek** (`incoming.confirm`) için her seferinde parola ve onay gerekir. Resmileştirmeden önce aynı sohbette `sales.get` ile güncel taslağı kontrol et.

Süre dolduğunda ilk uygun işlemde seçenekler yeniden görünür. Oturumu ayrı başlatmak veya daha kısa bir süre seçmek için “Robom’da iki saatlik oturum aç” diyebilirsin. Ajan `session.start` çağırır. Süre 1–24 tam saattir ve varsayılan değer 24 saattir.

> [!WARNING]
> Diğer 54 API aracı yeni parola veya onay istemeden çalışır. Fatura iptali, taslak silme, ödeme ve tahsilat da buna dahildir. Canlı ortamda gerçek kayıtlar değişebilir.

**“Robom oturumum ne zaman bitiyor?”** ile `session.status`, **“Robom ortak oturumunu kapat”** ile `session.stop` çağrılır. Sohbeti kapatmak süreyi durdurmaz. Süre kendiliğinden uzamaz. Profil değişikliği, yerel oturum sürecinin sonlanması veya bilgisayarın yeniden başlatılması oturumu bitirir. HTTP bağlantısı bu yetkiyi kullanamaz. Ortak oturum açıkken Dangerous Mode başlatılamaz.

[Ortak oturum akışını aç](https://bezata.github.io/robom-mcp/session.html)

## Dangerous Mode · Süreli otomatik onay

**Varsayılan olarak kapalıdır.** Yerel `stdio` bağlantısında `session.startDangerous` ile etkin profilin ortamını (`sandbox` veya `production`) ve 1–15 dakika arasında bir süre seç. Tarayıcıda hesabı, ortamı ve süreyi kontrol et. Yerel parolanı girip risk kutusunu işaretleyerek oturumu başlat. Sohbetteki istek tek başına yetki vermez.

> [!WARNING]
> Süre boyunca aynı MCP sürecini paylaşan **tüm sohbetlerin tüm Robom işlemleri** otomatik onaylanır. Yazdığın görev asistana talimat verir, araç yetkisini sınırlamaz. Canlı ortamda gerçek fatura kesilebilir, GİB’e bildirim yapılabilir, kontör harcanabilir, belge iptal edilebilir, kayıt silinebilir veya ödeme ve tahsilat kaydedilebilir.

### Ajanın başlatmasına izin ver

1. Normal bir işlem için açtığın [onay ekranında](docs/images/agent-permission.png) **Ajan izni · İsteğe bağlı** bölümünü genişlet. En uzun oturum süresini seç, **Ajana tek kullanımlık izin ver** kutusunu işaretle ve **Onayla ve izin ver** düğmesine bas.
2. İşlem başarıyla tamamlanıp sonuç alındığında izin hazırdır. Otomatik onay hâlâ kapalıdır. Ajanın başlatmasını istiyorsan görev, ortam ve süreyi açıkça yaz.

> Robom’da sandbox ortamında 3 dakikalık Dangerous Mode’u sen başlat. Önce riski bildir. Yalnızca bu ayın satış faturalarını listele. İş bitince veya hata olursa oturumu kapat.

Ajan `session.startDangerous` aracını şu bilgilerle çağırabilir. Aynı değerleri `robom-dangerous-mode` istem şablonunda kullanırken `minutes` alanını `"3"` olarak gönder.

```json
{"activation":"agent","environment":"sandbox","minutes":3,"task":"Bu ayın satış faturalarını listele."}
```

İzin, aynı profil ve MCP sürecinde **15 dakika içindeki bir sonraki araç çağrısı** için geçerlidir. Aynı süreci paylaşan başka bir sohbet de izni kullanabilir. MCP sohbet mesajının kaynağını doğrulayamaz. Yalnızca güvendiğin bir istemcide bu izni ver.

Kapsama uyan çağrı ikinci bir tarayıcı onayı olmadan oturumu başlatır. Ortam veya süre sınırı uyuşmazsa istek reddedilir. Başka bir işlem izni tüketir. Kullanılabilir izin yoksa ajan normal tarayıcı onayını ister. `session.stopDangerous` kullanılmamış izni de iptal eder. Göreve başlamak için sonuçta `data.dangerousMode` değerinin `true` olmasını bekle.

### Tarayıcıda kendin başlat

> Robom’da sandbox ortamında 3 dakikalık Dangerous Mode başlat. Önce riski açıkla ve onay bağlantısını bana göster. Ben etkinleştirince yalnızca bu ayın satış faturalarını listele. Bitince veya hata olursa `session.stopDangerous` ile kapat.

İstemci destekliyorsa `robom-dangerous-mode` şablonunu `{"environment":"sandbox","minutes":"3","task":"Bu ayın satış faturalarını listele."}` ile çağır. Resmileştirme için güncel `sales.get` önizlemesi hâlâ gerekir.

Oturumu hemen sonlandırmak için **“Dangerous Mode’u kapat”** yaz ve `session.stopDangerous` sonucunu kontrol et. Süre dolduğunda, profil değiştiğinde veya MCP süreci kapandığında otomatik onay sona erer. Tarayıcı sekmesini kapatmak oturumu sonlandırmaz. Gönderilmiş işlemler geri alınmaz. HTTP bağlantısında her işlem ayrı onay ister.

## İşlem akışları

[Tüm akışları tarayıcıda aç ↗](https://bezata.github.io/robom-mcp/) · [Deutsch](https://bezata.github.io/robom-mcp/#de) · [Kod düzeni ve veri akışı](docs/architecture.md)

[İlk kurulum](https://bezata.github.io/robom-mcp/setup.html) · [Sistem mimarisi](https://bezata.github.io/robom-mcp/architecture.html) · [Tek seferlik onay](https://bezata.github.io/robom-mcp/approval.html) · [Fatura bulma ve PDF indirme](https://bezata.github.io/robom-mcp/retrieval.html) · [Taslak hazırlama](https://bezata.github.io/robom-mcp/draft.html) · [Faturayı resmileştirme](https://bezata.github.io/robom-mcp/issue.html) · [Gelen faturaları inceleme](https://bezata.github.io/robom-mcp/incoming.html) · [Tahsilat takibi](https://bezata.github.io/robom-mcp/collections.html) · [Sürüm ve VirusTotal taraması](https://bezata.github.io/robom-mcp/release.html) · [Dangerous Mode ve oturumu kapatma](https://bezata.github.io/robom-mcp/dangerous.html)

### [İlk kurulum ↗](https://bezata.github.io/robom-mcp/setup.html)

<a href="https://bezata.github.io/robom-mcp/setup.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/setup-sm.png">
    <img src="docs/images/setup.png" alt="İlk kurulum">
  </picture>
</a>

### [Sistem mimarisi ↗](https://bezata.github.io/robom-mcp/architecture.html)

<a href="https://bezata.github.io/robom-mcp/architecture.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/architecture-sm.png">
    <img src="docs/images/architecture.png" alt="Sistem mimarisi">
  </picture>
</a>

### [Tek seferlik onay ↗](https://bezata.github.io/robom-mcp/approval.html)

<a href="https://bezata.github.io/robom-mcp/approval.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/approval-sm.png">
    <img src="docs/images/approval.png" alt="Tek seferlik onay">
  </picture>
</a>

### [Fatura bulma ve PDF indirme ↗](https://bezata.github.io/robom-mcp/retrieval.html)

<a href="https://bezata.github.io/robom-mcp/retrieval.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/retrieval-sm.png">
    <img src="docs/images/retrieval.png" alt="Fatura bulma ve PDF indirme">
  </picture>
</a>

### [Taslak hazırlama ↗](https://bezata.github.io/robom-mcp/draft.html)

<a href="https://bezata.github.io/robom-mcp/draft.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/draft-sm.png">
    <img src="docs/images/draft.png" alt="Taslak hazırlama">
  </picture>
</a>

### [Faturayı resmileştirme ↗](https://bezata.github.io/robom-mcp/issue.html)

<a href="https://bezata.github.io/robom-mcp/issue.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/issue-sm.png">
    <img src="docs/images/issue.png" alt="Faturayı resmileştirme">
  </picture>
</a>

### [Gelen faturaları inceleme ↗](https://bezata.github.io/robom-mcp/incoming.html)

<a href="https://bezata.github.io/robom-mcp/incoming.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/incoming-sm.png">
    <img src="docs/images/incoming.png" alt="Gelen faturaları inceleme">
  </picture>
</a>

### [Tahsilat takibi ↗](https://bezata.github.io/robom-mcp/collections.html)

<a href="https://bezata.github.io/robom-mcp/collections.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/collections-sm.png">
    <img src="docs/images/collections.png" alt="Tahsilat takibi">
  </picture>
</a>

### [Sürüm ve VirusTotal taraması ↗](https://bezata.github.io/robom-mcp/release.html)

<a href="https://bezata.github.io/robom-mcp/release.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/release-sm.png">
    <img src="docs/images/release.png" alt="Sürüm ve VirusTotal taraması">
  </picture>
</a>

### [Dangerous Mode ve oturumu kapatma ↗](https://bezata.github.io/robom-mcp/dangerous.html)

<a href="https://bezata.github.io/robom-mcp/dangerous.html">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/dangerous-sm.png">
    <img src="docs/images/dangerous.png" alt="Dangerous Mode ve oturumu kapatma">
  </picture>
</a>

## Verilerin nerede saklanır?

- Profil `~/.robom-mcp/profile.enc` dosyasına şifreli kaydedilir. API anahtarı istemci ayarlarına yazılmaz.
- Onaylanan sorgunun sonucu kullandığın yapay zekâ istemcisine iletilir. PDF’ler `~/.robom-mcp/pdf/` altında şifrelenmeden saklanır.
- Varsayılan ortam `sandbox`. [Testten canlıya geçiş koşulları](docs/architecture.md) için ortam ve veri sınırlarını incele.

## VirusTotal

Rozet, sürümdeki JavaScript dosyası ile beş MCPB paketinin tarama sonuçlarını gösterir. Yayın süreci ayrıca son npm arşivini tarar ve doğrulanan dosyayı yayımlar. Sonuçlar tarama anını yansıtır.

<!-- verified-reports -->

## Geliştirme

```sh
bun run check
node scripts/release-pack.mjs
```

İlk komut tipleri, biçimi, derlemeyi, testleri ve araç envanterini doğrular. İkincisi npm arşivini oluşturup içeriğini kontrol eder. Testler gerçek Robom anahtarı gerektirmez.

[Sürüm notları](CHANGELOG.md) · [Paketleme](docs/release.md) · [LICENSE.md](LICENSE.md) · [Üçüncü taraf bildirimleri](THIRD_PARTY_NOTICES.txt)

---

<p align="center"><a href="https://github.com/bezata">@bezata</a></p>
