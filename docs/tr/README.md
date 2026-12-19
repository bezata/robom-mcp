# Robom MCP · Türkçe kılavuz

[Ana sayfa](../../README.md) · [Deutsch](../de/README.md) · [Mimari](../architecture.md) · [Araç listesi](../tool-inventory.json)

**İlk adım Robom Destek’ten API erişimi istemek.** Erişim açıldıktan sonra kurulumu bir kez terminalde yaparsın. Sonrasında işlemleri sohbette istersin ve her birini tarayıcıda ayrı ayrı onaylarsın. Buna fatura aramak ve PDF indirmek de dahil.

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

<a href="../diagrams/architecture.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/architecture-sm.png">
    <img src="../images/architecture.png" alt="Sistem mimarisi">
  </picture>
</a>

[Sistem mimarisi · HTML olarak aç](../diagrams/architecture.html)

Kurulum varsayılan olarak `sandbox` kullanır. Tek profil etkindir. Canlı ortama geçmek için panelde doğruladığın canlı anahtarı kullan. Kurulumdan önce `ROBOM_ENV=production` ve `ROBOM_PRODUCTION_URL=https://api.robom.com/v1` ayarla. Adres panelde farklıysa devam etme. Mevcut profili değiştirmek için `setup --replace-profile` kullan.

## 3. İlk sorguyu dene

> Robom’da `company.get` ile bağlı olduğum firmayı, modülü ve kalan kontörü göster.

1. İstemcinin sunduğu `http://127.0.0.1:…/review/…` bağlantısını **MCP’nin çalıştığı bilgisayarda** kendin aç. Sayfa dar ekranlara uyarlanır. Başka bir cihazdaki bağlantı o cihazın kendisine gider.
2. Yerel onay parolanı gir. Firma etiketini, test ortamını, işlemi ve gönderilecek alanları kontrol et. Uyuşmuyorsa reddet.
3. Tek seferlik onay verdiğinde istek başlar. İşlemin sonucunu sohbette kontrol et. Sekmeyi kapatmak gönderilmiş bir işlemi geri almaz.

İstemci otomatik devam etmezse **“Aynı araç ve parametrelerle, verilen `reviewId` ile sonucu al”** yaz. `approval_required` onay beklendiğini belirtir. `reviewId` sadece aynı çağrıyı sürdürür. Karar için en fazla iki dakika, tamamlanan sonucu bir kez almak için iki dakika daha vardır. Bir MCP sürecinde bekleyen işlemi bitirmeden yenisine geçme.

<a href="../diagrams/approval.html">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/approval-sm.png">
    <img src="../images/approval.png" alt="Onay akışı">
  </picture>
</a>

[Onay akışı · HTML olarak aç](../diagrams/approval.html)

## Fatura bul ve indir

> Ocak 2026’daki satış faturalarının ilk 10’unu listele. Numara, müşteri, tutar ve durumu göster. Ben seçene kadar ayrıntıları açma.

`sales.list` için örnek girdi aşağıda. Sonraki sayfa varsa `pages.next_cursor` değerini `cursor` olarak gönder. Her sayfa için yeniden onay gerekir.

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

## Sorun giderme

| Belirti | Yapılacak işlem |
| --- | --- |
| İstemci Robom’u görmüyor | `npx robom-mcp@latest doctor` ile yerel kaydı ve profil durumunu denetle. Bu kontrol Robom’a bağlanmaz. İstemcinin CLI sürümünü ve `mcp add` desteğini kontrol et. |
| Bağlantı süresi doldu | Henüz onay vermediysen yeniden iste. Onay verdiysen önce asıl işlemin sonucunu ve Robom panelini kontrol et. |
| Parola unutuldu veya anahtar yenilendi | `npx robom-mcp@latest setup --replace-profile` ile paylaşılan yerel profili yeniden oluştur. Bağlı istemcileri yeniden başlat. |
| `403` | Robom hata kodunu incele. API yetkisini, aboneliği ve sözleşme durumunu kontrol et. |
| `401` veya `429` | Ortam ve anahtar eşleşmesini kontrol et. Aynı anahtarı kullanan diğer oturumları kapat. Hız sınırında belirtilen süreyi bekle. |
| Yazma isteği kesildi | İşlem gerçekleşmiş olabilir. Taslak UUID’sini koru. Yeni UUID ile tekrar göndermeden önce panelde kayıt ve tahsilatı kontrol et. |

Onayladığın işlemin sonucu kullandığın yapay zekâ istemcisine ulaşır. Yalnızca ihtiyacın olan kayıtları iste. Canlı ortam ayarları ve güven sınırları için [mimariye](../architecture.md) bak.

---

[GitHub · @bezata](https://github.com/bezata)
