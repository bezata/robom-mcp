# Robom MCP · Mimari

[Ana sayfa](../README.md) · [Türkçe kılavuz](tr/README.md) · [Deutscher Leitfaden](de/README.md) · [Araç envanteri](tool-inventory.json)

**Normal modda her Robom işlemi için karar kullanıcıya ait.** İstemci aracı ve parametreleri seçer. MCP isteği doğrular, yerel tarayıcıda incelemeye sunar ve yalnızca kullanıcı o işlemi onayladığında Robom’a bağlanır. Listeleme, her ek sayfa, ayrıntı ve PDF indirme aynı denetimden geçer.

## Kurulum ve çalışma zamanı

Robom MCP, [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) protokolünü ve eski istemciler için uyumlu çağrı akışını destekler. Protokol tarihi, npm paket sürümünden bağımsızdır.

`robom-mcp setup` şifreli profili oluşturur ve seçilen istemcilere kullanıcı düzeyinde `robom` kaydı ekler. Codex, Claude Code, Gemini CLI ve Antigravity (`agy`) kendi `mcp add` komutlarıyla kaydedilir. Günlük kullanımda istemci kendi `stdio` sürecini başlatır. İnceleme sayfasını da bu süreç sunar. Ayrı servis veya açık terminal gerekmez.

[![Robom MCP’nin yerel istemciden Robom API’ye bağlantısı](images/architecture.png)](https://bezata.github.io/robom-mcp/architecture.html)

[Mimariyi HTML olarak aç](https://bezata.github.io/robom-mcp/architecture.html) · [Systemarchitektur auf Deutsch](https://bezata.github.io/robom-mcp/architecture.html#de)

## Onay akışı

[![Bir listeleme isteğinin onay ve ret yolları](images/approval.png)](https://bezata.github.io/robom-mcp/approval.html)

[Onay akışını HTML olarak aç](https://bezata.github.io/robom-mcp/approval.html) · [Freigabeablauf auf Deutsch](https://bezata.github.io/robom-mcp/approval.html#de)

### Normal modda onayın sınırları

- **Bağlantı** her çağrı için `127.0.0.1` üzerinde rastgele bir bağlantı noktası ve ayrı bir `/review/<uuid>` yolu kullanır. Sayfa dar ekranlara uyumludur. Tarayıcı ve MCP aynı bilgisayarda olmalıdır.
- **Karar** yerel parolayla açılan sayfada alınır. Sunucu `Host`, `Origin`, form türü ve tek kullanımlık form değerini denetler. Bağlantıyı açmak veya istemcideki araç iznini kabul etmek, sunucuya işlem yetkisi vermez.
- **İletim** varsayılan olarak araç yanıtı üzerinden yapılır. Yanıtta `approval_required`, `url` ve `reviewId` bulunur. Bağlantı ayrıca metinde yer alır. Böylece istemci URL istemlerini otomatik reddetse bile kullanıcı bağlantıyı sohbette görebilir.
- **İstemcinin kendi penceresi** için MCP sunucusunun ortamında `ROBOM_APPROVAL_DELIVERY=native` ayarlanabilir. URL istemlerini destekleyen istemciler bu durumda `inputRequired` ve `requestState` alır. Ret veya iptal isteği sonlandırır. Kabulden sonra da tarayıcıda karar vermek gerekir. URL desteği yoksa bağlantı araç yanıtında gelir.
- **Devam** için istemci aynı aracı özgün parametrelere `reviewId` ekleyerek yeniden çağırır. Sonuç hazır değilse bekleyen bağlantı döner. Parametre değişikliği reddedilir.
- **Süre** her süreçte tek bir bekleyen çağrı için en çok 120 saniyedir. İstek onay üzerine başlar. Tamamlanınca sonucu bir kez almak için 120 saniyelik yeni bir süre başlar. İstemci bağlantısının kopması gönderilmiş bir işlemi geri almaz.

## Ortak oturum ve SQLite

İlk uygun yerel araç çağrısı etkin bir oturum bulamazsa normal onay bağlantısında 24 saatlik oturum seçeneği sunulur. Sunucuyu başlatmak, araçları listelemek veya parolayı girmek tek başına oturum açmaz. Kullanıcı risk kutusunu işaretleyip oturumu açarsa yardımcı süreç ilk işlemi onay ekranındaki parametrelerle bir kez yürütür. Ajan aynı araç ve `reviewId` ile sonucu alır. Tek seferlik onay, HTTP bağlantısı, resmileştirme ve gelen fatura kararları ortak oturum başlatmaz.

`session.start` yalnızca yerel `stdio` istemcilerinde, tarayıcıda parola ve açık risk onayıyla çalışır. [Ortak oturum akışı](https://bezata.github.io/robom-mcp/session.html) 1–24 saat sürer. Varsayılan 24 saattir. `session.status` etkin ortamı ve bitişi gösterir. `session.stop` paylaşılan izni kaldırır.

- `~/.robom-mcp/session.sqlite` tek oturumun kimliğini, şifreli profilin özetini, ortamı, modülü ve zaman sınırlarını tutar. Bu özel dosyayı paylaşma. Parola, istemci anahtarı, OAuth belirteci ve işlem verileri bu veritabanına yazılmaz.
- Yerel yardımcı süreç açık profili yalnızca bellekte tutar. İstemciler işletim sisteminin yerel iletişim kanalı üzerinden işlem adı ve parametreleri gönderir. Yardımcı süreç araç şemasını, oturumu ve profil eşleşmesini yeniden denetler. Ağda yeni bir API açılmaz.
- `sales.issue` ve `incoming.confirm` yardımcı süreçte çalıştırılamaz. Kullanıcı bu işlemleri kendi tarayıcısında ayrıca onaylar. Diğer 54 araç otomatik çalışır. Başka bir istemcide yapılan yazma işlemi önceki taslak önizlemelerini geçersiz kılar. İptal, silme ve finansal kayıtlar da bu kapsamdadır.
- Profil değiştiğinde, süre dolduğunda veya oturum kapatıldığında yetki sona erer. İstemci yeniden başlatılabilir. Yardımcı süreç sonlanırsa veya bilgisayar yeniden başlarsa yeniden giriş gerekir. Yetkiyi aynı işletim sistemi kullanıcısıyla çalışan yerel süreçler paylaşır. HTTP oturumları bu yetkiyi devralmaz.

## Süreli otomatik onay

[Dangerous Mode akışını aç](https://bezata.github.io/robom-mcp/dangerous.html) · [Tüm akışlar](https://bezata.github.io/robom-mcp/)

Envanterdeki `approval: "always"` normal modun kuralıdır. `stdio` üzerinde `session.startDangerous` varsayılan olarak ayrı bir tarayıcı kararı gerektirir. Yerel parola, açık risk kabulü ve profille eşleşen ortam zorunludur. Etkinleştirme anından itibaren 1–15 dakika boyunca aynı süreçteki **bütün sohbetler** o profilin tüm işlemlerini otomatik onayla gerçekleştirebilir. `robom-dangerous-mode` istemi görev sınırlarını asistana bildirir. Bu sınırları sunucu uygulamaz.

Kullanıcı normal bir tarayıcı onayında isteğe bağlı olarak ajana tek kullanımlık izin verebilir. Başarılı sonucun `reviewId` ile alınması üzerine `agentGrant` etkin ortamı, en uzun oturum süresini ve iznin bitiş zamanını gösterir. İzin süreç belleğinde, tarayıcı kararından sonraki 15 dakika içinde yalnızca sıradaki araç çağrısında kullanılabilir. Aynı işlem sırasında iki çağrı gelirse izin ilk çağrıda tüketilir. Reddedilen veya başarısız bir işlem izin oluşturmaz.

Kullanıcının açık talebi üzerine ajan `session.startDangerous` aracına `activation: "agent"`, `task`, `environment` ve `minutes` ile başvurur. İzin geçerliyse `startedBy: "agent"` döner. Ortam veya süre sınırı uyuşmazsa çağrı reddedilir. İzin yoksa kullanıcıya görev ve riskleri içeren tarayıcı ekranı sunulur. Sunucu, sohbet metninin kaynağını doğrulayamaz. İstemciye verilen görev, yetkileri daraltmaz. `session.stopDangerous` kullanılmamış ajan iznini de iptal eder.

`session.stopDangerous`, süre sonu, profil değişikliği veya süreç kapanışı yetkiyi sonlandırır. Süre uzatmak için yeni bir kullanıcı kararı gerekir. Sekmeyi kapatmak yetkiyi kaldırmaz. İletilmiş istekler geri alınamaz. Şema, modül ve resmileştirme önizlemesi kontrolleri tüm modlarda uygulanır. HTTP bağlantısında süreli oturum araçları ve istemi sunulmaz.

## Kaynak kodun düzeni

Dizin düzeni [kObsidian](https://github.com/bezata/kObsidian) örneğini izler. Araç tanımı, işlem kararı ve ağ erişimi farklı katmanlarda tutulur.

```text
src/
├── assets/                Yerel Manrope yazı tipi
├── cli.ts                 Kurulum, tanılama ve sunucu girişleri
├── cli/                   İstemci keşfi, kayıt ve profil oluşturma
├── config/                Ortam, modül, izin verilen API adresleri ve sürüm
├── schema/                Ortak alanlar ve fatura şemaları
├── domain/
│   ├── plan.ts            Yöntem, hedef, gövde ve dosya yolunu hazırlar
│   └── approvals.ts       Karar süresini ve taslak önizlemelerini yönetir
├── lib/
│   ├── vault.ts           Profil şifreleme ve kilit açma
│   ├── json.ts            Uzun kayıt kimliklerini koruyan JSON dönüşümleri
│   └── robom-api-client.ts  Yetkilendirme, istek ve yanıt kontrolleri
└── server/
    ├── tools/             İş alanına göre araç tanımları
    ├── registry.ts        Araçları toplar ve ad çakışmasını denetler
    ├── create-server.ts   MCP araçlarını ve devam akışını kaydeder
    ├── shared-session.ts  Yerel ortak oturum süreci
    ├── session-tools.ts   Süreli oturum araçları ve istem şablonu
    ├── reviews.ts         Geçici yerel HTTP sunucusu ve sonuç teslimi
    ├── approval-ui.ts     Türkçe onay sayfaları
    └── stdio.ts, http.ts  MCP bağlantı seçenekleri
skills/robom/SKILL.md      İstemciye sunulan kullanım yönergeleri
docs/tool-inventory.json   Koddan üretilen araç listesi
tests/                     Sözleşme ve davranış testleri
```

[Araç envanteri](tool-inventory.json) 12 alanda 56 aracı kapsar. Bunların 37’si okur, 19’u değişiklik yapar. 14 araç için `advanced` modülü gerekir. Tanımlar yöntem, yol, şema ve [Robom belgelerindeki](https://dev.robom.com/) kaynak bağlantısını içerir. İstemci serbest URL, kimlik doğrulama başlığı veya özel HTTP yöntemi seçemez. OAuth belirteci sunucunun iç işlemidir.

## Fatura güvenliği

| Adım | MCP’nin uyguladığı kontrol |
| --- | --- |
| `sales.createDraft` | Gövdeye `mode: "draft"` ekler. Verilmişse çağrının UUID’sini korur, aksi halde üretir. Modüle göre ödeme alanını denetler. |
| `sales.get` | Kimliği eşleşen `not_formalized` kaydında alıcı adı, belge türü, tarih, para birimi, satırlar, KDV ve toplamları doğrular. Eksikse kaydı gösterir ancak `snapshot` üretmez. Önizlemeyi aynı süreçte en çok 120 saniye tutar. |
| `sales.issue` | Aynı kayıt kimliği ve geçerli `snapshot` ister. Normal modda saklanan ayrıntıları yeni bir karara sunar. Onay süresi önizlemenin geçerliliğini aşamaz. |
| Sonuç kontrolü | `formalizing` sürerken kullanıcı yeni bir `sales.get` ile güncel durumu sorgular. Otomatik tekrar yoktur. |

Onaylanan her yazma işlemi süreçteki tüm önizlemeleri temizler. Aynı faturayı yeniden okumak önceki önizlemeyi geçersiz kılar. **Önizleme, Robom kaydını kilitlemez.** Başka bir istemci veya panel, okuma ile resmileştirme arasında kaydı değiştirebilir. Eşzamanlı düzenleme varsa işlemi durdur ve son değişiklikten sonra kaydı yeniden oku.

## Veri ve bağlantı sınırları

| Konu | Davranış |
| --- | --- |
| Yerel profil | `~/.robom-mcp/profile.enc` dosyası scrypt ile türetilen anahtar ve AES-256-GCM ile korunur. Aynı işletim sistemi hesabındaki istemciler tek profili kullanır. Açılan profil ve belirteç süreç belleğinde kalabilir. Profil değişikliği algılandığında bekleyen karar, belirteç ve önizlemeler temizlenir. |
| Ortam | Varsayılan `sandbox` adresi `https://api-sandbox.robom.com/v1`. Canlı profil oluştururken `ROBOM_ENV=production` ve `ROBOM_PRODUCTION_URL` açıkça gerekir. İzin verilen adresler `https://api-live.robom.com/v1` ve `https://api.robom.com/v1`. Sunucu yalnızca profilde seçilen adrese bağlanır ve diğer adrese geçmez. Geçişten önce adresi ve yetkiyi kendi panelinden doğrula. |
| API | Onaydan sonra `client_credentials` kullanılır. Belirteç süreçte saklanır. Son 60 saniyesinde yenilenir. `401` önbelleği temizler. `429` bekleme süresini başlatır. Her ağ isteğinin süre sınırı 25 saniyedir. |
| Sonuçlar | Başarılı JSON yanıtları en çok 8 MiB olabilir ve istemciye iletilir. PDF’ler en çok 20 MiB olabilir. `~/.robom-mcp/pdf/` altına kaydedilir. İstemci dosya yolunu ve bayt sayısını alır. PDF’ler ayrıca şifrelenmez. |
| İsteğe bağlı HTTP | `http://127.0.0.1:3789/mcp` yerel MCP bağlantısı için ayrı bir `ROBOM_HTTP_TOKEN` gerekir. `Origin` içeren istekler reddedilir. Bu uç nokta geçici onay sayfasından bağımsızdır. |

Bir yazma isteğinin sonucu belirsizse önce Robom panelinden kaydı kontrol et. UUID’yi ve varsa istek kimliğini sakla. Aynı işlemi yeniden göndermek mükerrer kayıt oluşturabilir.

## Profilsiz doğrulama ve performans

MCP keşfi için profil veya Robom anahtarı gerekmez. İstemci `stdio` ile başlatabilir. Parametresiz çağrıda terminal yardım gösterir, standart girişi bir istemci sağlıyorsa sunucu JSON-RPC dinler. [Araç başvurusu](tools.md) bu bağlantıdan üretilir.

```sh
bun install --frozen-lockfile
bun run smoke
docker build -t robom-mcp:discovery .
node scripts/smoke.ts --docker
```

Docker testi, salt okunur dosya sistemiyle ve ağ kapalıyken MCP bağlantısı kurar, araçları ve istemleri listeler. İmaj yerel profili içermez. Gerçek işlemler için sunucuyu ve tarayıcıyı aynı bilgisayarda çalıştır. Dizin hizmetlerine profil yükleme.

0.2.2 derlemesinde macOS arm64 ve Node.js 26.15.1 ile yedi yerel keşif çalışmasının ortancası **126 ms** oldu (117–187 ms). Ölçüm, `scripts/smoke.ts` içindeki `discover()` çağrısını kapsar. Her seferinde yeni bir süreç başlar, bağlantı kurulur, listeler alınır ve süreç kapanır. npm indirme, derleme, Docker, insan onayı ve Robom API süreleri ölçüme dahil değildir. Bu değer bilgisayara ve yüke göre değişir.

## Geliştirme ve doğrulama

Yeni bir araç eklerken `src/server/tools/` altında ilgili tanımı, doğrulama şemasını ve kaynak bağlantısını ekle. Onay, ret, süre aşımı ve hatalı parametre davranışlarını test et. `bun run inventory` ile envanteri güncelle. `bun run check` türleri, biçim kurallarını, derlemeyi, testleri ve envanter tutarlılığını denetler.

Linux CI çalışmasında Chrome gerçek form gönderimiyle yerel parola, onay ve ret adımlarını sınar. Robom yanıtları örnek verilerden gelir. Yerelde aynı testi çalıştırmak için `ROBOM_TEST_CHROME` değişkenine Chrome veya Chromium’un çalıştırılabilir dosya yolunu ver. Değişken tanımsızsa yalnızca bu tarayıcı testi atlanır.

```sh
ROBOM_TEST_CHROME="$(command -v google-chrome)" bun run check
```

---

[GitHub · @bezata](https://github.com/bezata)
