# Robom MCP · Araç başvurusu

Bu sayfayı `bun run inventory` yerel sunucunun MCP yanıtlarından üretir. [Kurulum](../README.md#kurulum) · [Girdi örnekleri](tr/README.md#fatura-bul-ve-indir) · [API yolları](tool-inventory.json)

Yerel stdio bağlantısında 61 araç, 0 kaynak ve 1 istem şablonu var. HTTP yalnızca 56 API aracını sunar.

## Araçlar

Normal modda her Robom isteğini ayrı onayla. İlk çağrıda `reviewId` gönderme. Onay bağlantısını yalnızca kullanıcı açar. Karardan sonra aynı aracı aynı parametrelerle ve dönen `reviewId` ile çağır. Sonuç belirsizse tekrar göndermeden önce Robom panelini kontrol et.

Ortak oturumda yalnızca `sales.issue` ve `incoming.confirm` ayrıca onay ister. Dangerous Mode tüm API işlemlerini otomatik onaylar. [Riskler ve süreler](../README.md#ortak-oturum--24-saat)

Yıldızlı alanlar zorunlu. Gelişmiş modül gereken araçlar ayrıca işaretlidir.

| Araç | Girdi | Kullanım |
| --- | --- | --- |
| `sales.list` | `limit`, `cursor`, `issue_date_from`, `issue_date_to`, `updated_since`, `customer_id`, `status`, `type`, `category` | Satış faturalarını tarihe, müşteriye veya duruma göre ara. Normal modda her sayfa ayrı onay ister. |
| `sales.get` | `id*` | Satış faturasının satırlarını, toplamlarını ve durumunu getir. Uygun taslakta sales.issue için iki dakika geçerli tek kullanımlık snapshot verir. |
| `sales.pdf` | `id*` | Satış faturasını şifrelenmemiş PDF olarak yerel diske kaydeder. Her çağrı yeni bir dosya oluşturur ve yolunu döndürür. |
| `sales.createDraft` | `body*`, `uuid` | Yalnızca taslak kaydeder. Cari ve ürün kayıtlarını oluşturabilir veya güncelleyebilir, stok ayırabilir ve tahsilat ekleyebilir. |
| `sales.updateDraft` | `id*`, `body*` | Taslağı tüm satırlarıyla değiştirir. Eksik satırlar silinir. |
| `sales.issue` | `id*`, `snapshot*` | Aynı taslağın güncel sales.get önizlemesiyle faturayı resmileştirir. Canlı ortamda kontör harcanır ve GİB’e bildirim yapılır. Sonuç belirsizse tekrar gönderme. |
| `sales.deleteDraft` | `id*` | Taslak satış faturasını siler. Önce sales.get ile taslağı doğrula. Resmî belge iptali için sales.cancel koşullarını incele. |
| `sales.cancel` | `id*` | Resmileşmiş e-Arşiv veya e-SMM belgesini geri alınamayacak şekilde iptal eder. |
| `collections.list` **Gelişmiş** | `id*`, `limit`, `cursor` | Bir satış faturasının tahsilatlarını sayfa sayfa getir. Yeni tahsilat eklemeden önce aynı kaydı kontrol et. |
| `collections.add` **Gelişmiş** | `id*`, `body*` | Satış faturasına bir tahsilat kaydeder. Tutarı ve banka hesabını doğrula. Belirsiz sonuçta collections.list ile kontrol et, tekrar gönderme. |
| `collections.delete` **Gelişmiş** | `id*`, `collection_id*` | Satış faturası ve tahsilat kimlikleriyle kaydı siler. Diğer faturalara ayrılan paylar da silinir. Önce collections.list ile kontrol et. |
| `incoming.list` | `limit`, `cursor`, `issue_date_from`, `issue_date_to`, `updated_since`, `status`, `is_archived` | Gelen e-faturaları tarih, durum ve arşiv bilgisine göre sayfalar. Kabul veya ret kararı vermeden bekleyen belgeleri bul. |
| `incoming.get` | `id*` | Gelen e-faturayı kimliğiyle getir. Yanıt vermeden önce göndereni ve tutarı kontrol et. Belgenin durumunu değiştirmez. |
| `incoming.pdf` | `id*` | Gelen e-faturayı şifrelenmemiş PDF olarak yerel diske kaydeder. Her çağrı yeni bir dosya oluşturur ve yolunu döndürür. |
| `incoming.confirm` | `id*`, `body*` | Ticari e-faturayı kabul eder veya reddeder. Karar geri alınamaz. Önce incoming.get ile belgeyi kontrol et, kullanıcı adına karar verme. |
| `incoming.archive` | `id*` | Gelen e-faturayı arşive taşır. Kabul veya ret kararı için kullanılmaz. Geri almak için incoming.unarchive kullan. |
| `incoming.unarchive` | `id*` | Arşivdeki gelen e-faturayı yeniden etkin listeye taşır. Belgeyi incoming.list ile is_archived=true kullanarak bul. |
| `incoming.moveToExpenses` | `id*` | Gelen e-faturayı giderlere taşır. Stok ve bakiye değişebilir. Sonuç belirsizse tekrar göndermeden önce giderleri kontrol et. |
| `expenses.list` | `limit`, `cursor`, `category` | Giderleri belge türüne göre sayfalar. Ödeme kaydı veya gider PDF’i için buradaki gider kimliğini kullan. |
| `expenses.get` | `id*` | expenses.list sonucundaki giderin ayrıntılarını getir. Ödeme geçmişi için payments.list kullan. |
| `expenses.pdf` | `id*` | Gider belgesini şifrelenmemiş PDF olarak yerel diske kaydeder. Dosya yolu ve bayt sayısını döndürür. Her çağrı yeni dosya oluşturur. |
| `payments.list` **Gelişmiş** | `id*`, `limit`, `cursor` | Gider faturasına kaydedilen ödemeleri sayfalar. Yeni ödeme eklemeden önce aynı kaydı kontrol et. |
| `payments.add` **Gelişmiş** | `id*`, `body*` | Gider faturasına ödeme kaydı ekler. Hesabı ve tutarı doğrula. Belirsiz sonuçta payments.list ile kontrol et, tekrar gönderme. |
| `payments.delete` **Gelişmiş** | `id*`, `payment_id*` | Gider ve ödeme kimlikleriyle ödeme kaydını siler. Diğer giderlere ayrılan paylar da silinir. Önce payments.list ile doğrula. |
| `company.get` | Yok | Etkin profildeki firmanın Robom bilgilerini getir. İlk kurulumda hesabı doğrulamak için kullan. Parametre gerekmez. |
| `taxpayers.lookup` | `body*` | Alıcının vergi numarasıyla e-fatura mükellefiyetini sorgula. Taslaktan önce belge türünü ve posta kutusunu doğrulamak için kullan. |
| `contacts.list` | `limit`, `cursor`, `role`, `name`, `tax_number` | Müşteri veya tedarikçileri ad, rol ya da vergi numarasına göre ara. Fatura için cari kimliğini buradan al. |
| `contacts.get` | `id*` | Bir carinin bilgilerini kimliğiyle getir. Faturanın alıcısını doğrulamak için kullan. Bakiye için contacts.balance kullan. |
| `contacts.create` | `body*` | Müşteri veya tedarikçi kaydı oluşturur. Eşleşen cari kaydının üzerine yazılabilir. Önce contacts.list ile kontrol et. |
| `contacts.update` | `id*`, `body*` | Mevcut carinin bilgilerini ve rollerini değiştirir. Müşteri veya tedarikçi rollerinden en az birini seç. |
| `contacts.delete` | `id*` | Müşteri veya tedarikçi kaydını siler. Önce contacts.get ile hedefi ve kullanıcının silme isteğini doğrula. |
| `contacts.statement` **Gelişmiş** | `id*`, `limit`, `cursor`, `date_from`, `date_to` | Carinin hareketlerini tarih aralığına göre sayfalar. Yalnızca güncel bakiye gerekiyorsa contacts.balance kullan. |
| `contacts.balance` **Gelişmiş** | `id*` | Kimliği bilinen müşterinin veya tedarikçinin bakiyesini getir. Tek tek hareketler için contacts.statement kullan. |
| `products.list` | `limit`, `cursor`, `stock_type`, `name` | Ad ve stok türüne göre ürün veya hizmet ara. Satış faturası satırında kullanılacak product_id değerini buradan al. |
| `products.get` | `id*` | products.list ile bulunan ürün veya hizmetin ayrıntılarını getir. Stok geçmişi için products.movements kullan. |
| `products.movements` **Gelişmiş** | `id*`, `limit`, `cursor`, `warehouse_id`, `type` | Bir ürünün stok hareketlerini depo veya hareket türüne göre sayfalar. Tüm depo için warehouses.movements kullan. |
| `products.create` | `body*` | Fiyat, para birimi, birim, stok türü ve KDV bilgisiyle ürün veya hizmet oluşturur. Önce products.list ile mevcut kaydı ara. |
| `products.update` | `id*`, `body*` | Ürün veya hizmetin kart bilgilerini değiştirir. Yazmadan önce products.get ile kimlik ve güncel fiyatı doğrula. |
| `products.delete` | `id*` | Ürün veya hizmet kartını siler. Fatura satırı silmek için kullanılmaz. Önce products.get ile kaydı doğrula. |
| `accounts.list` **Gelişmiş** | `limit`, `cursor` | Tahsilat veya ödeme kaydı için kullanılacak banka hesabının kimliğini bul. Hesapları sayfa sayfa döndürür. |
| `accounts.get` **Gelişmiş** | `id*` | accounts.list ile bulunan banka hesabının ayrıntılarını doğrula. Ödeme veya tahsilat kaydetmez. |
| `warehouses.list` **Gelişmiş** | `limit`, `cursor` | Depoları sayfa sayfa getir. Fatura satırı veya stok hareketi sorgusu için depo kimliğini buradan al. |
| `warehouses.get` **Gelişmiş** | `id*` | warehouses.list sonucundaki deponun ayrıntılarını getir. Stok geçmişi için warehouses.movements kullan. |
| `warehouses.movements` **Gelişmiş** | `id*`, `limit`, `cursor`, `type` | Belirli bir deponun stok hareketlerini türe göre sayfalar. Bir ürünün hareketleri için products.movements kullan. |
| `reference.countries` | Yok | Cari adresindeki country_id alanı için Robom ülke listesini ve kimliklerini getir. Parametre gerekmez. |
| `reference.provinces` | Yok | Adres veya vergi dairesi seçimi için illeri getir. Sonuçtaki kimliği reference.districts veya reference.taxOffices aracına aktar. |
| `reference.districts` | `province_id*` | Seçilen ilin ilçelerini getir. Müşteri adresine ilçe eklerken il ve ilçe kimliklerini birlikte doğrula. |
| `reference.taxOffices` | `province_id` | Vergi dairelerini tüm iller veya belirli bir il için getir. Cari kaydındaki tax_office_id değerini seçmek için kullan. |
| `reference.units` | Yok | Ürün ve fatura satırlarındaki unit alanı için desteklenen ölçü birimlerini getir. Parametre gerekmez. |
| `reference.currencies` | Yok | Ürün veya fatura için desteklenen para birimlerini getir. Belirli bir tarihin kuru için reference.exchangeRates kullan. |
| `reference.vatRates` | Yok | Robom’un desteklediği KDV oranlarını getir. Sıfır oranlı satır için ayrıca reference.vatExemptionCodes ile kodları incele. |
| `reference.exchangeRates` | `date*` | Seçilen tarihteki döviz kurlarını getir. Para birimi listesini almak için reference.currencies kullan. |
| `reference.reverseChargeRates` | Yok | Fatura satırındaki tevkifat oranlarını getir. Eşleşen kodu bulmak için reference.reverseChargeCodes kullan. |
| `reference.reverseChargeCodes` | Yok | Fatura satırındaki tevkifat kodlarını getir. Oranlar için reference.reverseChargeRates kullan. |
| `reference.vatExemptionCodes` | Yok | Sıfır KDV içeren faturanın vat_exemption alanında kullanılabilen istisna kodlarını getir. Seçimi kullanıcıyla doğrula. |
| `reference.whtRates` | Yok | Faturanın wht_rate alanı için stopaj oranlarını getir. KDV tevkifatı için reference.reverseChargeRates kullan. |
| `session.start` | `environment`, `hours` | Kullanıcı isterse aynı bilgisayardaki yerel MCP istemcileri için 1–24 saatlik oturum aç. Varsayılan 24 saat. Ortak oturumda sales.issue ve incoming.confirm için parola ve onay gerekir. İptal, silme ve para hareketleri dahil diğer API işlemleri otomatik çalışır. Riski bildir ve bağlantıyı kullanıcıya göster. Parolayı sohbette isteme. Kendin onaylama. |
| `session.status` | Yok | Ortak oturumun etkinliğini, ortamını ve bitişini bildirir. Süreyi uzatmaz. Bekleyen tek kullanımlık ajan iznini tüketir. |
| `session.stop` | Yok | Bu bilgisayardaki tüm yerel istemcilerin ortak oturumunu sonlandırır ve bekleyen ajan iznini siler. Gönderilmiş işlemleri geri almaz. |
| `session.startDangerous` | `environment*`, `minutes*`, `activation`, `task` | Yüksek risk. Dangerous Mode etkinken bu süreçte tüm işlemler otomatik onaylanır. Canlıda gerçek fatura kesilebilir, iptal ve silme yapılabilir. Önce kapsamı ve riski bildir. Kullanıcı ajandan açıkça görev, ortam ve süre belirterek başlatmasını isterse activation=agent ve task ile çağır. Önceden verilen tek kullanımlık izin varsa hemen başlar. Aksi halde yerel bağlantıyı kullanıcıya göster. Sayfayı kendin açma, onaylama veya süreyi yenileme. |
| `session.stopDangerous` | Yok | Bu süreçte Dangerous Mode’u kapatır ve kullanılmamış ajan iznini iptal eder. Ortak oturum için session.stop kullan. Önceden gönderilen işlemleri geri almaz. |

## Kaynaklar

Sunucu MCP kaynağı sunmaz. Fatura ve PDF erişimi araçlar üzerinden gerçekleşir.

## MCP istemleri

- `robom-dangerous-mode` · Dangerous Mode etkinken bu süreçte tüm işlemler otomatik onaylanır. Canlıda gerçek fatura kesilebilir, iptal ve silme yapılabilir. Bu şablon oturumu kendi başına açmaz.
