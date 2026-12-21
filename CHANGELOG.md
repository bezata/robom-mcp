# Sürüm notları

## 0.3.0

- **Lisans değişikliği.** Bu sürüm [PolyForm Noncommercial 1.0.0](LICENSE.md) ile yayımlanır. Ticari olmayan kullanım ve değişiklikler ile lisansın bildirim koşullarına uygun yeniden dağıtım mümkündür. Ücretli serbest çalışmalar için tanınan özel faturalama izni bu sürümde yoktur.
- [0.2.2 sürümünün koşulları](https://github.com/bezata/robom-mcp/blob/v0.2.2/LICENSE.md) değişmedi. Araçlar, işlem onayları ve oturum kuralları aynı kaldı.

## 0.2.2

- Profil ve API anahtarı gerekmeden yerel araçları ve istemleri keşfedebilirsin. MCP istemcisi komutu parametresiz başlatırsa standart giriş üzerinden iletişim kurar. Etkileşimli terminalde yardım ekranı korunur.
- Araç açıklamaları artık hangi kimliği kullanacağını, işlemin etkisini ve ilişkili araçları anlatıyor. Fatura satırları dahil tüm girdilere açıklama eklendi. Onay almayan oturum komutları artık `reviewId` istemiyor.
- Yerel MCP bağlantısından [araç başvurusu](docs/tools.md) ve README sayaçları üretiliyor. Dizinler için npm kimliği, yerel başlatma tanımları ve ağsız sınanabilen Docker imajı eklendi.
- Sürüm iş akışı beş çalıştırılabilir dosyayı da ayrı ayrı VirusTotal taramasına alıyor. CLI, beş MCPB ve npm arşiviyle birlikte toplam 12 rapor bekleniyor.

## 0.2.1

- İlk uygun yerel işlemde onay ekranı 24 saatlik ortak oturum seçeneğini otomatik sunar. Riskleri kabul edip oturumu açtığında ilk işlem de aynı onayla çalışır. Tek seferlik onay seçeneği korunur.
- Oturum süresi dolduğunda veya yardımcı süreç kapandığında sonraki uygun istekte giriş seçeneği yeniden görünür. Resmileştirme ve gelen fatura kararları ortak oturumda da ayrı onay ister.
- Yeni akış için Türkçe ve Almanca kılavuzlar, HTML diyagramı ve ajan talimatları güncellendi.

## 0.2.0

- Yeni `session.start`, `session.status` ve `session.stop` araçları aynı bilgisayarda paylaşılan, varsayılan 24 saatlik bir oturum sağlar. Resmileştirme ile gelen faturanın kabul ve reddi ayrı onay gerektirir. Kalan 54 araç etkin oturumda otomatik çalışır.
- Kurucu kayıtlı istemciler için de yerel sunucuyu günceller. Canlı profillerde `api-live.robom.com` adresi desteklenir.

- Robom MCP artık onay bağlantısını varsayılan olarak araç yanıtında döndürüyor. Codex gibi istemciler kendi onay pencerelerini kapatsa bile bağlantı sohbette gösterilebiliyor. Tarayıcıda tek seferlik onay koşulu korunuyor.

## 0.1.1

- Kullanıcı isterse ajan, önceden verilen tek kullanımlık izinle Dangerous Mode’u başlatabilir. İzin aynı profil ve MCP sürecinde, 15 dakika içindeki bir sonraki çağrı için geçerlidir.
- Onay ekranına oturum süresi üst sınırı, MCP istemine ve araç açıklamalarına ajanla başlatma seçeneği eklendi.

## 0.1.0

- Robom API v1 için 12 grupta 56 MCP aracı.
- Varsayılan olarak listeleme ve indirmeler dahil her işlemde tek kullanımlık onay. Taslaktan resmî faturaya geçişte yeni önizleme kontrolü.
- İsteğe bağlı, süreli Dangerous Mode için iki oturum aracı ve bir MCP istem şablonu.
- Codex, Claude Code, Gemini CLI ve Antigravity için Türkçe kurulum ve şifreli profil.
- Türkçe ve Almanca kılavuzlar, çevrimdışı HTML diyagramları ve Robom Destek yönlendirmeli beceri.
- npm, beş platformun çalıştırılabilir dosyaları ve MCPB paketleri için sürüm otomasyonu.
- Beş MCPB paketi, JavaScript dosyası ve npm arşivi için yayın öncesi VirusTotal taraması ve README rozeti.
