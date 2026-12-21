<div align="center">

# Robom MCP

**Faturanı sohbette bul, taslağını incele ve resmileştirmeyi kendin onayla.**

[![npm sürümü](https://img.shields.io/npm/v/robom-mcp?logo=npm&logoColor=white&labelColor=181d27&color=cb3837)](https://www.npmjs.com/package/robom-mcp)
[![Son ay npm indirmeleri](https://img.shields.io/npm/dm/robom-mcp?label=downloads&logo=npm&logoColor=white&labelColor=181d27&color=cb3837)](https://www.npmjs.com/package/robom-mcp)
[![GitHub sürümü](https://img.shields.io/github/v/release/bezata/robom-mcp?label=release&logo=github&sort=semver&labelColor=181d27&color=175cd3)](https://github.com/bezata/robom-mcp/releases/latest)
[![PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/license-PolyForm_Noncommercial_1.0.0-175cd3?labelColor=181d27)](LICENSE.md)
[![CI](https://img.shields.io/github/actions/workflow/status/bezata/robom-mcp/ci.yml?branch=main&event=push&label=CI&logo=githubactions&logoColor=white&labelColor=181d27)](https://github.com/bezata/robom-mcp/actions/workflows/ci.yml)

[![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28-175cd3?logo=modelcontextprotocol&logoColor=white&labelColor=181d27)](https://modelcontextprotocol.io/specification/2026-07-28)
[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-0c795f?logo=nodedotjs&logoColor=white&labelColor=181d27)](https://nodejs.org/)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white&labelColor=181d27)](https://github.com/bezata/robom-mcp/blob/main/tsconfig.json)
<!-- inventory -->
[![MCP tools](https://img.shields.io/badge/MCP_tools-61-175cd3?labelColor=181d27)](docs/tools.md#araçlar)
[![MCP resources](https://img.shields.io/badge/MCP_resources-0-175cd3?labelColor=181d27)](docs/tools.md#kaynaklar)
[![MCP prompts](https://img.shields.io/badge/MCP_prompts-1-175cd3?labelColor=181d27)](docs/tools.md#mcp-istemleri)
<!-- /inventory -->

[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-10b981)](https://registry.modelcontextprotocol.io/?q=io.github.bezata%2Frobom-mcp)
[![VirusTotal](https://img.shields.io/endpoint?url=https%3A%2F%2Funpkg.com%2Frobom-mcp%40latest%2Fdocs%2Fvirustotal.json)](https://www.npmjs.com/package/robom-mcp#virustotal)
[![Glama](https://glama.ai/mcp/servers/bezata/robom-mcp/badges/score.svg)](https://glama.ai/mcp/servers/bezata/robom-mcp)

Codex · Claude Code · Gemini CLI · Antigravity

<br />

[**Kurulum**](#kurulum) ·
[**Hızlı başlangıç**](#hızlı-başlangıç) ·
[**Onay ekranı**](#normal-modda-onay-ekranı) ·
[**Mimari**](#mimari) ·
[**Araçlar**](#araç-yüzeyi) ·
[**Yapılandırma**](#yapılandırma) ·
[**Belgeler**](#belgeler)

[Türkçe](docs/tr/README.md) / [Deutsch](docs/de/README.md)

[![Robom MCP server](https://glama.ai/mcp/servers/bezata/robom-mcp/badges/card.svg)](https://glama.ai/mcp/servers/bezata/robom-mcp)

</div>

---

> “Ocak ayındaki satış faturalarımı listele. Birini seçtiğimde PDF’ini indir.”

Robom MCP, [Robom API v1](https://dev.robom.com/) ile çalışan bağımsız bir Model Context Protocol sunucusudur. İstemcin onu bilgisayarında otomatik başlatır. Terminali yalnızca kurulumda kullanırsın. **İlk uygun işlemde tarayıcıdan tek seferlik onay verebilir veya [24 saatlik ortak oturum](#ortak-oturum--24-saat) açabilirsin.**

## Neden Robom MCP

- **Karar sende.** Varsayılan modda listeleme ve PDF indirme dahil her işlem, kendi bilgisayarında açtığın sayfada ayrı onay ister. Reddedersen veya süre dolarsa Robom’a istek gitmez.
- **12 alanda 56 API aracı.** 37’si okur, 19’u değişiklik yapar. İstemci serbest URL, kimlik doğrulama başlığı veya HTTP yöntemi seçemez.
- **Resmileştirme iki adımlı.** `sales.issue`, aynı faturanın son iki dakika içinde onaylanan önizlemesini ister. Taslak ile resmî fatura ayrı işlemlerdir.
- **Anahtar şifreli profilde.** Profil scrypt ile türetilen anahtar ve AES-256-GCM ile korunur. API anahtarı istemci ayarlarına yazılmaz.
- **Önce test ortamı.** Varsayılan ortam `sandbox`. Canlı ortam açık bir kurulum ayarı ister ve sohbetten değiştirilemez.
- **Tek komutla kurulum.** Kurucu Codex, Claude Code, Gemini CLI ve Antigravity kayıtlarını senin onayınla ekler.
- **Doğrulanabilir sürümler.** [GitHub sürüm notlarında](https://github.com/bezata/robom-mcp/releases/latest) dosya özetlerini ve VirusTotal raporlarını karşılaştırabilirsin.

---

## Kurulum

**0.3.0 ile lisans değişti.** [PolyForm Noncommercial 1.0.0](LICENSE.md) ticari olmayan kullanıma izin verir. Ücretli serbest çalışmaların için kendi adına fatura düzenleme izni bu sürümde yoktur.

1. **Robom Destek’ten API erişimi iste.** Panelde **Destek & Yardım → Yeni Talep Oluştur** bölümünü aç. [Örnek talep metni](docs/tr/README.md#1-test-anahtarını-al) hazır.
2. Erişim açılınca **Ayarlar → API Erişimi** bölümünde bir **Test** anahtarı oluştur. Anahtarı yalnızca kurulum ekranına gir. Sohbette paylaştığın bir anahtar varsa önce yenile.
3. Node.js 24 veya üzeriyle kurulumu başlat.

```sh
npx robom-mcp@latest setup
```

**Güncelleme** için `npx robom-mcp@latest setup --clients-only --yes` çalıştır ve istemciyi yeniden başlat. Kurucu yerel sunucuyu yeniler. Profil ve mevcut istemci kayıtları korunur.

Kurulum, API bilgilerini ve yeni bir yerel onay parolasını ister. Yüklü `codex`, `claude`, `gemini` ve `agy` komutlarını bulur. Seçimini onayladığında eksik bağlantıları kullanıcı hesabına ekler. Mevcut `robom` kayıtlarını korur. İstemcini yeniden başlat.

Profil olmadan araçları incelemek için bir MCP istemcisinde komut olarak `npx`, argüman olarak `["-y", "robom-mcp@latest", "stdio"]` kullan. Bu adım profil oluşturmaz ve Robom’a bağlanmaz. Fatura işlemleri için aynı bilgisayarda kurulumu tamamla.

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

---

## Hızlı başlangıç

Kurulumdan sonra istemcini yeniden başlat. Tipik bir oturum şöyle ilerler.

```
Sen:  "Robom’da firma bilgilerimi ve kalan kontörü göster."
LLM:  company.get  →  approval_required + http://127.0.0.1:…/review/…
Sen:  bağlantıyı aç  →  yerel parola  →  ortamı ve hesabı kontrol et  →  Bir kez onayla
LLM:  aynı çağrı + reviewId  →  firma, modül ve kalan kontör

Sen:  "Ocak ayındaki satış faturalarımı listele. Birini seçtiğimde PDF’ini indir."
LLM:  sales.list  →  onay  →  fatura listesi
      sales.get   →  onay  →  seçilen faturanın ayrıntıları
      sales.pdf   →  onay  →  ~/.robom-mcp/pdf/ altındaki dosya yolu

Sen:  "Alıcının e-fatura mükellefiyetini kontrol et ve bir taslak hazırla."
LLM:  taxpayers.lookup    →  onay  →  mükellefiyet durumu
      sales.createDraft   →  onay  →  taslak (mode: "draft")

Sen:  "Taslağı tekrar oku. Tutarı kontrol ettikten sonra resmileştir."
LLM:  sales.get    →  onay  →  önizleme · en çok iki dakika geçerli
      sales.issue  →  alıcıyı ve tutarı gösteren yeni onay  →  resmî fatura
```

[Adım adım anlatım ve girdi örnekleri](docs/tr/README.md) · [Sorun giderme](docs/tr/README.md#sorun-giderme)

---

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

---

## Faturalarla çalış

| Sohbette iste | Kullanılan araçlar |
| --- | --- |
| “Bu ayki satışlarımı bul ve seçtiğim faturanın PDF’ini kaydet.” | `sales.list` · `sales.get` · `sales.pdf` |
| “Gelen e-faturaları göster. Henüz kabul veya ret işlemi yapma.” | `incoming.list` · `incoming.get` |
| “Alıcının e-fatura mükellefiyetini kontrol et ve bir taslak hazırla.” | `taxpayers.lookup` · `sales.createDraft` |
| “Taslağı tekrar oku. Tutarı kontrol ettikten sonra resmileştirme onayımı iste.” | `sales.get` · `sales.issue` |
| “Bu faturaya işlenen tahsilatları listele.” | `collections.list` |

Taslak oluşturma ve resmileştirme ayrı işlemlerdir. `sales.issue` aynı faturanın son iki dakika içinde onaylanan önizlemesini gerektirir. Robom panelinde değişiklik yaptıysan taslağı yeniden oku. Canlı işlem kontör harcayabilir ve GİB’e bildirim yapabilir. Sonuç belirsizse tekrar göndermeden önce paneli kontrol et.

---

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

---

## Mimari

```
┌──────────────────────────────────────────────────────────────────────┐
│                           MCP istemcileri                            │
│           Codex · Claude Code · Gemini CLI · Antigravity             │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ JSON-RPC 2.0 · MCP 2026-07-28
               ┌───────────────────┴───────────────────┐
               ▼                                       ▼
     ┌──────────────────┐                 ┌─────────────────────────┐
     │ stdio            │                 │ Yerel HTTP · isteğe     │
     │ istemci başlatır │                 │ bağlı · 127.0.0.1:3789  │
     └─────────┬────────┘                 └────────────┬────────────┘
               └───────────────────┬───────────────────┘
                                   ▼
                ┌──────────────────────────────────────┐
                │             MCP sunucusu             │
                │  56 API aracı · stdio üzerinde       │
                │  5 oturum aracı ve 1 istem şablonu   │
                └──────────────────┬───────────────────┘
                                   ▼
                ┌──────────────────────────────────────┐
                │            Onay katmanı              │
                │  istek planı → 127.0.0.1 üzerinde    │
                │  inceleme sayfası → parola ve karar  │
                └──────────────────┬───────────────────┘
                                   │ yalnızca onaydan sonra
                                   ▼
                ┌──────────────────────────────────────┐
                │         Robom API istemcisi          │
                │  OAuth client_credentials · tek      │
                │  adres · 25 saniyelik istek sınırı   │
                └──────────────────┬───────────────────┘
                                   ▼
                ┌──────────────────────────────────────┐
                │    Robom API v1 · test veya canlı    │
                └──────────────────────────────────────┘

        ~/.robom-mcp/   profile.enc · session.sqlite · pdf/
```

[Katmanlar ve onay sınırları](docs/architecture.md) · [Profilsiz doğrulama ve performans](docs/architecture.md#profilsiz-doğrulama-ve-performans)

### İşlem akışları

[Tüm akışları tarayıcıda aç ↗](https://bezata.github.io/robom-mcp/) · [Deutsch](https://bezata.github.io/robom-mcp/#de) · [Kod düzeni ve veri akışı](docs/architecture.md)

[İlk kurulum](https://bezata.github.io/robom-mcp/setup.html) · [Sistem mimarisi](https://bezata.github.io/robom-mcp/architecture.html) · [Tek seferlik onay](https://bezata.github.io/robom-mcp/approval.html) · [Fatura bulma ve PDF indirme](https://bezata.github.io/robom-mcp/retrieval.html) · [Taslak hazırlama](https://bezata.github.io/robom-mcp/draft.html) · [Faturayı resmileştirme](https://bezata.github.io/robom-mcp/issue.html) · [Gelen faturaları inceleme](https://bezata.github.io/robom-mcp/incoming.html) · [Tahsilat takibi](https://bezata.github.io/robom-mcp/collections.html) · [Sürüm ve VirusTotal taraması](https://bezata.github.io/robom-mcp/release.html) · [Dangerous Mode ve oturumu kapatma](https://bezata.github.io/robom-mcp/dangerous.html)

<details>
<summary><b>On akışın görselleri</b></summary>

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

</details>

---

## Araç yüzeyi

**12 alanda 56 API aracı.** 37’si okuma, 19’u yazma işlemi yapar. 14 araç `advanced` modülü gerektirir. Güncel liste her zaman [`docs/tool-inventory.json`](docs/tool-inventory.json) dosyasında.

| Alan | Araç | Okuma · Yazma | İşlemler |
|---|---:|---:|---|
| `sales.*` | 8 | 3 · 5 | `list` · `get` · `pdf` · `createDraft` · `updateDraft` · `issue` · `deleteDraft` · `cancel` |
| `incoming.*` | 7 | 3 · 4 | `list` · `get` · `pdf` · `confirm` · `archive` · `unarchive` · `moveToExpenses` |
| `expenses.*` | 3 | 3 · 0 | `list` · `get` · `pdf` |
| `collections.*` | 3 | 1 · 2 | `list` · `add` · `delete` · tümü `advanced` |
| `payments.*` | 3 | 1 · 2 | `list` · `add` · `delete` · tümü `advanced` |
| `contacts.*` | 7 | 4 · 3 | `list` · `get` · `create` · `update` · `delete` · `statement` ve `balance` `advanced` |
| `products.*` | 6 | 3 · 3 | `list` · `get` · `create` · `update` · `delete` · `movements` `advanced` |
| `accounts.*` | 2 | 2 · 0 | `list` · `get` · tümü `advanced` |
| `warehouses.*` | 3 | 3 · 0 | `list` · `get` · `movements` · tümü `advanced` |
| `company.*` | 1 | 1 · 0 | `get` |
| `taxpayers.*` | 1 | 1 · 0 | `lookup` |
| `reference.*` | 12 | 12 · 0 | Ülke, il, ilçe, vergi dairesi, birim, para birimi, kur, KDV, tevkifat ve istisna kodları |

**Oturum araçları** yalnızca yerel `stdio` bağlantısında sunulur.

| Araç | Ne yapar |
|---|---|
| `session.start` · `session.status` · `session.stop` | 1–24 saatlik [ortak oturumu](#ortak-oturum--24-saat) açar, gösterir ve kapatır |
| `session.startDangerous` · `session.stopDangerous` | 1–15 dakikalık [Dangerous Mode](#dangerous-mode--süreli-otomatik-onay) oturumunu açar ve kapatır |

**MCP istem şablonu** `robom-dangerous-mode` ile çağrılır. [Robom becerisi](skills/robom/SKILL.md) API erişimi ve fatura adımları için istemciye rehberlik eder.

---

## Yapılandırma

Günlük kullanımda ortam değişkeni gerekmez. Kurulum sihirbazı değerleri sorar ve şifreli profile yazar. Aşağıdaki değişkenler kurulumu önceden doldurmak veya isteğe bağlı davranışları açmak içindir. Doldurulmuş değerleri depoya veya MCP istemci ayarlarına koyma.

| Değişken | Varsayılan | Amaç |
|---|---|---|
| `ROBOM_ENV` | `sandbox` | Kurulumda ortam. `sandbox` veya `production`. |
| `ROBOM_PRODUCTION_URL` | — | Canlı ortamda zorunlu. `https://api-live.robom.com/v1` veya `https://api.robom.com/v1`. |
| `ROBOM_COMPANY` | — | Kurulumda firma için yerel etiket. |
| `ROBOM_CLIENT_ID` | — | Kurulumda Robom API Client ID. |
| `ROBOM_CLIENT_SECRET` | — | Kurulumda Robom API Client Secret. |
| `ROBOM_MODULE` | `basic` | Kurulumda modül. `basic` veya `advanced`. Robom aboneliğinle eşleşmeli. |
| `ROBOM_APPROVAL_PASSWORD` | — | Kurulumda 12–256 karakterli yerel onay parolası. Verilmezse sihirbaz sorar. |
| `ROBOM_APPROVAL_DELIVERY` | araç yanıtı | `native` ise onay bağlantısı istemcinin kendi penceresinde sunulur. |
| `ROBOM_HTTP_TOKEN` | — | İsteğe bağlı yerel HTTP bağlantısı için en az 32 rastgele karakter. Robom anahtarından ayrıdır. |
| `ROBOM_TEST_CHROME` | — | Geliştirmede tarayıcı testini çalıştıracak Chrome veya Chromium yolu. |

Örnek dosya [`.env.example`](https://github.com/bezata/robom-mcp/blob/main/.env.example). Mevcut profili değiştirmek için `npx robom-mcp@latest setup --replace-profile`, yerel kaydı denetlemek için `npx robom-mcp@latest doctor` kullan.

---

## Verilerin nerede saklanır?

- Profil `~/.robom-mcp/profile.enc` dosyasına şifreli kaydedilir. API anahtarı istemci ayarlarına yazılmaz.
- Onaylanan sorgunun sonucu kullandığın yapay zekâ istemcisine iletilir. PDF’ler `~/.robom-mcp/pdf/` altında şifrelenmeden saklanır.
- Varsayılan ortam `sandbox`. [Testten canlıya geçiş koşulları](docs/architecture.md) için ortam ve veri sınırlarını incele.

## VirusTotal

Rozet npm’deki en son sürümün tarama sonuçlarını gösterir. 0.2.2’den itibaren önce JavaScript dosyası, beş çalıştırılabilir dosya ve beş MCPB paketi taranır. On bir rapor paket içine eklenir. Son npm arşivi ayrıca taranır. On ikinci raporu ve SHA-256 değerlerini [GitHub sürüm notlarında](https://github.com/bezata/robom-mcp/releases/latest) bulabilirsin. Sonuçlar tarama anını yansıtır.

<!-- verified-reports -->

---

## Glama

[Resmî MCP Registry kaydı](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.bezata%2Frobom-mcp/versions/latest) npm paketini ve yerel başlatma komutunu gösterir. Robom’a erişmek ve işlemleri onaylamak için sunucuyu kendi bilgisayarında çalıştır.

[Glama sayfasında](https://glama.ai/mcp/servers/bezata/robom-mcp) dizinin güncel değerlendirmesini görebilirsin. Yerel profilini, Robom anahtarlarını ve onay parolanı çevrimiçi inceleme araçlarına verme. [Araç listesini](docs/tools.md) hesap açmadan inceleyebilirsin.

---

## Belgeler

| | |
|---|---|
| [docs/README.md](docs/README.md) | Belge dizini: hangi soru hangi sayfada |
| [docs/tr/README.md](docs/tr/README.md) | Türkçe kılavuz: API erişimi, kurulum, fatura adımları ve sorun giderme |
| [docs/de/README.md](docs/de/README.md) | Deutscher Leitfaden |
| [docs/architecture.md](docs/architecture.md) | Onay akışı, ortak oturum, kaynak kod düzeni, veri ve bağlantı sınırları |
| [docs/tools.md](docs/tools.md) | Yerel araçlar, gerekli girdiler, kaynaklar ve istem şablonları |
| [docs/tool-inventory.json](docs/tool-inventory.json) | Koddan üretilen araç listesi: yöntem, yol ve Robom belge bağlantısı |
| [docs/release.md](docs/release.md) | Paketleme, VirusTotal taraması ve yayın |
| [skills/robom/SKILL.md](skills/robom/SKILL.md) | İstemciye sunulan kullanım yönergeleri |
| [CHANGELOG.md](CHANGELOG.md) | Sürüm notları |

---

## Geliştirme

```sh
bun install --frozen-lockfile
bun run check
node scripts/release-pack.mjs
```

`bun run check` tipleri, biçimi, derlemeyi, testleri ve araç envanterini doğrular. Son komut npm arşivini oluşturup içeriğini kontrol eder. Testler gerçek Robom anahtarı gerektirmez.

Yeni araç ekleme adımları [mimari belgesinde](docs/architecture.md).

---

## Lisans

0.3.0 sürümünden itibaren [PolyForm Noncommercial License 1.0.0](LICENSE.md) geçerlidir. Yazılımı ticari olmayan amaçlarla kullanabilir ve değiştirebilirsin. Kopyaları dağıtırken lisans metnini veya bağlantısını ve `Required Notice:` ile başlayan bildirimleri alıcıya ilet.

[0.2.2 sürümünün lisansı](https://github.com/bezata/robom-mcp/blob/v0.2.2/LICENSE.md) o sürüm için geçerlidir. [Üçüncü taraf bileşenler](THIRD_PARTY_NOTICES.txt) kendi lisanslarına tabidir.

---

<p align="center"><a href="https://github.com/bezata">@bezata</a></p>
