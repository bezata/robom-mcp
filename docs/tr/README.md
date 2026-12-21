# Robom MCP · Türkçe kılavuz

[Ana sayfa](../../README.md) · [Deutsch](../de/README.md) · [Mimari](../architecture.md) · [Araç listesi](../tools.md)

**İlk adım Robom Destek’ten API erişimi istemek.** Erişim açıldıktan sonra kurulumu bir kez terminalde yaparsın. Sonrasında işlemleri sohbette istersin. Normal modda her birini tarayıcıda ayrı ayrı onaylarsın. Buna fatura aramak ve PDF indirmek de dahil.

**0.3.0 ile lisans değişti.** [PolyForm Noncommercial 1.0.0](../../LICENSE.md) ticari olmayan kullanıma izin verir. Önceki sürümün ücretli serbest çalışmalar için tanıdığı özel izin artık geçerli değildir. Yeniden dağıtımda lisans metnini veya bağlantısını ve zorunlu bildirimleri ekle.

Önce [araçları ve gerekli girdileri](../tools.md) inceleyebilirsin. Bir MCP istemcisinde `npx -y robom-mcp@latest stdio` ile araçları listelemek profil veya API anahtarı gerektirmez. Fatura işlemlerinden önce yerel kurulumu tamamla.

## 1. Test anahtarını al

Robom panelinde **Destek & Yardım → Yeni Talep Oluştur** yolunu izle. Örnek mesajı kendi hesabın için uyarlayabilirsin.

> Merhaba, Robom MCP ile kendi faturalarımı yönetmek için test ortamında API erişimi istiyorum. API Erişimi menüsünü açabilir ve hesabımdaki modülü doğrulayabilir misiniz?

Erişim açılınca kurucu hesapla **Ayarlar → API Erişimi → API Anahtarı Oluştur** bölümünde **Test** ortamını seç. Paneldeki adres `https://api-sandbox.robom.com/v1` olmalı. Client ID ve Client Secret değerlerini güvenli bir yerde sakla. [Robom iletişim](https://robom.com/iletisim/) · [API belgeleri](https://dev.robom.com/)

**Anahtarı sohbette paylaştıysan kurulumdan önce yenile.** Yeni anahtarı da destek talebine, sohbet mesajına, komut satırına veya depoya yazma.

## 2. İstemcilerini bağla

Node.js 24 veya üstüyle tek komutla kur. Kaynak koddan çalışıyorsan aşağıdaki ikinci yolu seç.

```sh
npx robom-mcp@latest setup
```

**Güncelleme** için `npx robom-mcp@latest setup --clients-only --yes` çalıştır ve istemciyi yeniden başlat. Kurucu yerel sunucuyu yeniler. Profil ve mevcut istemci kayıtları korunur.

<details>
<summary>Kaynak koddan kurulum · Bun ve Node.js 24+</summary>

Depo dizininde çalıştır.

```sh
bun install --frozen-lockfile
bun run build
node dist/cli.js setup
```

Diğer kurulum komutlarında da `npx robom-mcp@latest` yerine `node dist/cli.js` yazabilirsin.

</details>

1. Firma için tanıyacağın bir etiket gir. Bu etiket yerel bir isimdir. Robom’daki gerçek unvanı ilk sorguda kontrol et.
2. Client ID ile Client Secret değerlerini kurulumun ilgili alanlarına gir. Secret yazarken ekranda görünmez.
3. **Fatura Yönetimi** için `basic`, **Cari Hesap Takibi** için `advanced` seç. Seçimin Robom aboneliğinle eşleşmeli.
4. 12–256 karakterli, yalnızca bu kurulum için kullanacağın bir onay parolası belirle. Profil `~/.robom-mcp/profile.enc` dosyasına şifreli kaydedilir.
5. Kurulumun bulduğu istemcileri gözden geçir ve kaydı onayla. İstemciyi yeniden başlat. İstemci MCP sunucusunu kendisi açar.

| İstemci | Aranan komut |
| --- | --- |
| Codex | `codex` |
| Claude Code | `claude` |
| Gemini CLI | `gemini` |
| Antigravity | `agy` |

Kurulum, kurulu istemcilerin kendi `mcp add` komutlarını kullanır. Mevcut `robom` kaydını korur. İstemci sürümüne göre bağlantının gösterimi değişebilir. Yalnızca belirli istemciler için örneğin `npx robom-mcp@latest setup --clients codex,agy` kullan. `--dry-run` değişiklikleri önceden gösterir. `--clients-only` profil adımını erteler. `--yes` yalnızca istemci kaydını onaylar.

<a href="https://bezata.github.io/robom-mcp/architecture.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/architecture-sm.png">
    <img src="../images/architecture.png" alt="Sistem mimarisi">
  </picture>
</a>

[Sistem mimarisi · HTML olarak aç](https://bezata.github.io/robom-mcp/architecture.html)

Kurulum varsayılan olarak `sandbox` kullanır. Tek profil etkindir. Canlı ortama geçmek için panelde doğruladığın canlı anahtarı kullan. Kurulumdan önce `ROBOM_ENV=production` ayarla. `ROBOM_PRODUCTION_URL` için canlı anahtarın yanında gösterilen adresi aynen kullan. Yalnızca `https://api-live.robom.com/v1` ve `https://api.robom.com/v1` desteklenir. Mevcut profili değiştirmek için `setup --replace-profile` kullan.

## 3. İlk sorguyu dene

> Robom’da `company.get` ile bağlı olduğum firmayı, modülü ve kalan kontörü göster.

1. Sohbetteki `http://127.0.0.1:…/review/…` bağlantısını **MCP’nin çalıştığı bilgisayarda** kendin aç. Sayfa dar ekranlara uyarlanır. Başka bir cihazdaki bağlantı o cihazın kendisine gider.
2. Yerel onay parolanı gir. Firma etiketini, test ortamını, işlemi ve gönderilecek alanları kontrol et. Uyuşmuyorsa reddet.
3. Tek seferlik onay verdiğinde istek başlar. İşlemin sonucunu sohbette kontrol et. Sekmeyi kapatmak gönderilmiş bir işlemi geri almaz.

İstemci otomatik devam etmezse **“Aynı araç ve parametrelerle, verilen `reviewId` ile sonucu al”** yaz. `approval_required` onay beklendiğini belirtir. `reviewId` sadece aynı çağrıyı sürdürür. Karar için en fazla iki dakika, tamamlanan sonucu bir kez almak için iki dakika daha vardır. Bir MCP sürecinde bekleyen işlemi bitirmeden yenisine geçme.

<a href="https://bezata.github.io/robom-mcp/approval.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/approval-sm.png">
    <img src="../images/approval.png" alt="Onay akışı">
  </picture>
</a>

[Onay akışı · HTML olarak aç](https://bezata.github.io/robom-mcp/approval.html)

## Fatura bul ve indir

> Ocak 2026’daki satış faturalarının ilk 10’unu listele. Numara, müşteri, tutar ve durumu göster. Ben seçene kadar ayrıntıları açma.

`sales.list` için örnek girdi aşağıda. Sonraki sayfa varsa `pages.next_cursor` değerini `cursor` olarak gönder. Normal modda her sayfa için yeniden onay gerekir.

```json
{"issue_date_from":"2026-01-01","issue_date_to":"2026-01-31","limit":10}
```

Seçtiğin faturanın kayıt kimliğiyle `sales.get` ayrıntıları, `sales.pdf` ise uygun belgenin PDF’ini getirir. PDF `~/.robom-mcp/pdf/` altında saklanır. Sohbete dosya yolu döner. Profil şifrelemesi PDF’leri kapsamaz.

Gelen belgeler için `incoming.list`, `incoming.get` ve `incoming.pdf` kullan. Arşivi ayrıca `is_archived: true` ile sorgula. Giderlere aktarılmış e-faturaları `expenses.list` ve `category: "einvoice"` ile ara. Bir belgeyi yalnızca incelemek için giderlere taşıma.

## Taslaktan resmî faturaya

> Önce müşteriyi ve ürünleri doğrula. İki adet hizmet için birim fiyatı 550 TL, KDV oranı %20 olan bir taslak hazırla. Resmileştirme.

Önce `contacts.list` ve `products.list` ile kimlikleri doğrula. Alıcının e-fatura durumunu `taxpayers.lookup` ile kontrol et. Aşağıdaki `sales.createDraft` örneği `basic` modülünde e-Arşiv için temsili kimlikler kullanır. Tarihi, belge türünü ve tutarları işlemden önce doğrula.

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

- **Taslak kaydı** cari veya ürün kartlarını değiştirebilir ve stok ayırabilir. `advanced` için `body.payment.due_date` gerekir. Banka hesabı belirtmek tahsilat kaydı oluşturabilir. `sales.updateDraft` tüm satırları değiştirir. Gönderilmeyen satırlar silinir.
- **Son kontrol** için aynı oturumda `sales.get` çağrısını onayla. Uygun taslakta dönen `snapshot` en çok iki dakika geçerlidir. Başka biri taslağı düzenliyorsa dur. Son değişiklikten sonra ayrıntıları yeniden al. Önizleme Robom’daki kaydı kilitlemez.
- **Resmileştirme** ayrı bir karardır. `sales.issue` için aynı `id` ve taze `snapshot` gerekir. Canlı ortamda işlem kontör harcar ve GİB’e bildirim yapar. `formalizing` işlem sürüyor demektir. Yeniden göndermeden `sales.get` ile durumu izle.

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

1. Normal bir işlem için açtığın [onay ekranında](../images/agent-permission.png) **Ajan izni · İsteğe bağlı** bölümünü genişlet. En uzun oturum süresini seç, **Ajana tek kullanımlık izin ver** kutusunu işaretle ve **Onayla ve izin ver** düğmesine bas.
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

[İlk kurulum](https://bezata.github.io/robom-mcp/setup.html) · [Sistem mimarisi](https://bezata.github.io/robom-mcp/architecture.html) · [Tek seferlik onay](https://bezata.github.io/robom-mcp/approval.html) · [Fatura bulma ve PDF indirme](https://bezata.github.io/robom-mcp/retrieval.html) · [Taslak hazırlama](https://bezata.github.io/robom-mcp/draft.html) · [Faturayı resmileştirme](https://bezata.github.io/robom-mcp/issue.html) · [Gelen faturaları inceleme](https://bezata.github.io/robom-mcp/incoming.html) · [Tahsilat takibi](https://bezata.github.io/robom-mcp/collections.html) · [Sürüm ve VirusTotal taraması](https://bezata.github.io/robom-mcp/release.html) · [Dangerous Mode ve oturumu kapatma](https://bezata.github.io/robom-mcp/dangerous.html)

<details>
<summary>İlk kurulum</summary>

[İlk kurulum · HTML ↗](https://bezata.github.io/robom-mcp/setup.html)

<a href="https://bezata.github.io/robom-mcp/setup.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/setup-sm.png">
    <img src="../images/setup.png" alt="İlk kurulum">
  </picture>
</a>

</details>

<details>
<summary>Fatura bulma ve PDF indirme</summary>

[Fatura bulma ve PDF indirme · HTML ↗](https://bezata.github.io/robom-mcp/retrieval.html)

<a href="https://bezata.github.io/robom-mcp/retrieval.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/retrieval-sm.png">
    <img src="../images/retrieval.png" alt="Fatura bulma ve PDF indirme">
  </picture>
</a>

</details>

<details>
<summary>Taslak hazırlama</summary>

[Taslak hazırlama · HTML ↗](https://bezata.github.io/robom-mcp/draft.html)

<a href="https://bezata.github.io/robom-mcp/draft.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/draft-sm.png">
    <img src="../images/draft.png" alt="Taslak hazırlama">
  </picture>
</a>

</details>

<details>
<summary>Faturayı resmileştirme</summary>

[Faturayı resmileştirme · HTML ↗](https://bezata.github.io/robom-mcp/issue.html)

<a href="https://bezata.github.io/robom-mcp/issue.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/issue-sm.png">
    <img src="../images/issue.png" alt="Faturayı resmileştirme">
  </picture>
</a>

</details>

<details>
<summary>Gelen faturaları inceleme</summary>

[Gelen faturaları inceleme · HTML ↗](https://bezata.github.io/robom-mcp/incoming.html)

<a href="https://bezata.github.io/robom-mcp/incoming.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/incoming-sm.png">
    <img src="../images/incoming.png" alt="Gelen faturaları inceleme">
  </picture>
</a>

</details>

<details>
<summary>Tahsilat takibi</summary>

[Tahsilat takibi · HTML ↗](https://bezata.github.io/robom-mcp/collections.html)

<a href="https://bezata.github.io/robom-mcp/collections.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/collections-sm.png">
    <img src="../images/collections.png" alt="Tahsilat takibi">
  </picture>
</a>

</details>

<details>
<summary>Sürüm ve VirusTotal taraması</summary>

[Sürüm ve VirusTotal taraması · HTML ↗](https://bezata.github.io/robom-mcp/release.html)

<a href="https://bezata.github.io/robom-mcp/release.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/release-sm.png">
    <img src="../images/release.png" alt="Sürüm ve VirusTotal taraması">
  </picture>
</a>

</details>

<details>
<summary>Dangerous Mode ve oturumu kapatma</summary>

[Dangerous Mode ve oturumu kapatma · HTML ↗](https://bezata.github.io/robom-mcp/dangerous.html)

<a href="https://bezata.github.io/robom-mcp/dangerous.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/dangerous-sm.png">
    <img src="../images/dangerous.png" alt="Dangerous Mode ve oturumu kapatma">
  </picture>
</a>

</details>

## Sorun giderme

| Belirti | Yapılacak işlem |
| --- | --- |
| İstemci Robom’u görmüyor | `npx robom-mcp@latest doctor` ile yerel kaydı ve profil durumunu denetle. Bu kontrol Robom’a bağlanmaz. İstemcinin CLI sürümünü ve `mcp add` desteğini kontrol et. |
| Codex bağlantıyı göstermeden isteği iptal ediyor | Varsayılan ayarda bağlantı sohbette gelir. MCP sunucusunda `ROBOM_APPROVAL_DELIVERY=native` ayarlıysa kaldır ve istemciyi yeniden başlat. Codex’in onay politikasını değiştirmen gerekmez. |
| Bağlantı süresi doldu | Henüz onay vermediysen yeniden iste. Onay verdiysen önce asıl işlemin sonucunu ve Robom panelini kontrol et. |
| Parola unutuldu veya anahtar yenilendi | `npx robom-mcp@latest setup --replace-profile` ile paylaşılan yerel profili yeniden oluştur. Bağlı istemcileri yeniden başlat. |
| `403` | Robom hata kodunu incele. API yetkisini, aboneliği ve sözleşme durumunu kontrol et. |
| `401` veya `429` | Ortam ve anahtar eşleşmesini kontrol et. Aynı anahtarı kullanan diğer oturumları kapat. Hız sınırında belirtilen süreyi bekle. |
| Yazma isteği kesildi | İşlem gerçekleşmiş olabilir. Taslak UUID’sini koru. Yeni UUID ile tekrar göndermeden önce panelde kayıt ve tahsilatı kontrol et. |

Onayladığın işlemin sonucu kullandığın yapay zekâ istemcisine ulaşır. Yalnızca ihtiyacın olan kayıtları iste. Canlı ortam ayarları ve güven sınırları için [mimariye](../architecture.md) bak.

---

[GitHub · @bezata](https://github.com/bezata)
