---
name: kod-degisiklik-paketi
description: Kullanıcının projesine dokunmadan, önerilen kod değişikliklerini kullanıcının seçtiği bir klasöre "kod değişiklik paketi" olarak yazmak, Kod Değişiklik Paketleri uygulamasında fark, değişiklik geçmişi ve "uygulandı / uygulanmadı" etiketleriyle göstermek ve istenirse Web Test Uygulaması ile test etmek için kullan. Kullanıcı "projede değişiklik yapma", "önizleme", "paket hazırla" dediğinde ya da bir projede kod değişikliği istediğinde.
---

# Kod değişiklik paketi

Bu skill herhangi bir projede çalışır. Temel kural: **kullanıcının projesine asla yazılmaz.** Proje sadece okunur. Önerilen kod, kullanıcının seçtiği **paket klasörüne** yazılır ve kullanıcı değişiklikleri kendisi uygular.

## 1. Başlarken: kullanıcıya sor, sonra hatırla

İlk kullanımda kullanıcıdan şunları öğren. Varsayım yapma, uydurma:

1. **Proje klasörü**: değişikliğin yapılacağı projenin kökü (ör. `D:\Projeler\Site\Web`). Bu klasör sadece okunur.
2. **Paket klasörü**: paketlerin yazılacağı yer. Önerilen varsayılan `Belgeler\KodPaketleri`. Kullanıcı başka bir yer söylerse onu kullan. Paket klasörü proje klasörünün içinde olamaz; öyle bir yer söylenirse bunu belirt ve başka bir yer iste.
3. **Ortamlar** (isteğe bağlı): canlı, test ve lokal adresler. Bilinmeyeni boş bırak.

Bunları paket klasöründeki `kdp-ayarlar.json` dosyasına yaz ve sonraki işlerde oradan oku. Kullanıcıya tekrar sorma:

```json
{"projeler": [{"ad": "Site.Web", "yol": "D:\\Projeler\\Site\\Web",
  "ortamlar": {"live": "https://...", "test": "https://...", "local": "http://localhost:5000"}}]}
```

## 2. Kurallar

- **Projeye hiçbir şey yazma.** Dosya oluşturma, silme ya da değiştirme yok. Proje dosyalarını her işte yeniden oku, eski bir kopyaya güvenme.
- **Sadece paket klasörüne yaz.** Bulut oturumunda `device_commit_files`'ın hedefi yalnızca paket klasörü olabilir. Paket klasörü bağlı değilse kullanıcıdan o klasör için izin iste.
- **Mid seviye bir yazılımcı gibi yaz.** Projenin mevcut stiline uy: açık değişken adları (projede Türkçe kullanılıyorsa Türkçe), sade `foreach`/`if` akışı, okunur ve adım adım kod. Uzun LINQ zincirlerinden, ileri seviye desenlerden ve gereksiz soyutlamalardan kaçın. CSS'i çok satırlı yaz. Projede kullanıldığı doğrulanmamış bir kütüphane yerine düz JS kullan.
- **Kendi yorum satırını ekleme.** `//`, `/* */`, `@* *@`, `<!-- -->`, `#` yazma. Orijinal dosyada bulunan yorumlar kalır. Açıklamaların yeri paketteki `note`, `summary` ve `open_questions` alanlarıdır. Otomatik üretilen dosyaların kendi biçimi istisnadır (ör. `Designer.cs` içindeki `/// <summary>`).
- **Tam dosya.** Her önerilen dosya, orijinalin üzerine kurulmuş tam dosyadır. Yeni dosyalar `added` olur.
- **Bağımlı dosyaları unutma.** Örnekler: kaynak dosyaları (resx ve Designer), proje dosyasına `Compile/Content Include`, önbellek temizleme noktaları, route tanımları.
- **Belirsiz değeri uydurma.** Örneğin bir ID, enum anlamı ya da ayar değeri belli değilse `open_questions` listesine yaz ve kullanıcıya sor.
- **Okuma biçimi.** Dosyaları `utf-8-sig` ile oku ve CRLF'yi LF'ye çevir. Değişiklikleri tekil metin değişimiyle yap (`degistir`): eski metin dosyada tam bir kez geçmeli.

## 3. Paketi oluşturma

`scripts/kdp.py` kütüphanesini kullan. Her iş için kendi çalışma klasöründe küçük bir build script'i yaz:

```python
import sys; sys.path.insert(0, '<skill klasörü>/scripts')
import kdp

PROJE = r'D:\Projeler\Site\Web'
o = kdp.oku(PROJE + r'\Controllers\HomeController.cs')
n = kdp.degistir(o, 'eski metin', 'yeni metin')

p = kdp.Paket('anasayfa-duyurular', 'Ana sayfa duyuruları', 'Site.Web', PROJE,
              ozet='Ana sayfaya son 5 duyuru eklendi.',
              ortamlar={'live': '', 'test': '', 'local': 'http://localhost:5000'})
p.ekle('Controllers/HomeController.cs', o, n, 'Duyurular modele eklendi.')
p.soru('Duyuru sayısı 5 mi olmalı?')
p.kaydet(r'C:\Users\ad\Documents\KodPaketleri',
         degisiklik_basligi='İlk sürüm', yerel_proje_kopyasi=PROJE)
```

- `kaydet` şunları yapar: `packages/<id>/package.json` dosyasını yazar, `packages/index.json` listesini günceller, aynı paket daha önce varsa değişen dosyaları **saatiyle değişiklik geçmişine** ekler ve `yerel_proje_kopyasi` verilirse projeyle karşılaştırıp `projectCheck` alanını doldurur.
- Paket id'si kısa ve kalıcı olmalı. Aynı iş üzerindeki her düzeltme aynı id ile kaydedilir, böylece geçmişe eklenir.
- Her düzeltmede `degisiklik_basligi`'na ne değiştiğini tek cümleyle yaz. Kullanıcı geçmişte "15:40 · Boş başlıklar düzeltildi" gibi görür.
- Sayfa değişikliklerinde istersen `p.onizleme_html` ile örnek veriyle çalışan tek dosyalık bir önizleme ekle.
- Bulut oturumunda: proje dosyalarını `device_stage_files` ile oku, paketi kendi çalışma klasöründe üret, mevcut `package.json`'ı önce `device_stage_files` ile al (geçmiş ve test sonuçları korunsun), sonra `device_commit_files` ile paket klasörüne yaz.

## 4. Kod Değişiklik Paketleri uygulaması

Kullanıcı paketleri "Kod Değişiklik Paketleri" masaüstü uygulamasında görür. Uygulama ilk açılışta paket klasörünü sorar.

- Solda dosya listesi, altında **değişiklik geçmişi** (saat saat) bulunur. Ortada Fark / Yeni hali / Eski hali görünümleri ve kopyalama düğmesi var, sağda önizleme. Resx dosyaları VS'teki gibi tablo olarak görünür ve yeni satırlar tabloya yapıştırılabilir biçimde kopyalanır.
- Üstte **proje seçim kutusu** var. Bir proje seçilince yalnız o projenin paketleri listelenir ve **Proje özeti** açılır: paket sayısı, değişen dosya ve satır sayısı, projede olmayan değişiklikler, son test sonuçları ve tüm paketlerdeki değişikliklerin zaman sırasıyla listesi.
- **Ayarlar** penceresinde projeler (ad, klasör, canlı/test/lokal adres), paket klasörü ve Web Test adresi değiştirilir. Projeler paket klasöründeki `kdp-ayarlar.json` dosyasına yazılır; Claude da aynı dosyayı okur. Paketin `project` alanı, bu dosyadaki proje `ad` alanıyla aynı olmalı. Paketlerinden silinen projeler `gizli` listesinde tutulur; bu dosyayı yazarken `gizli` alanını koru.
- **Yenile** düğmesi, Ayarlar'daki proje klasörünü (yoksa paketteki `projectPath`) okur. Her dosyanın ve her geçmiş kaydının yanına kırmızı **Güncellenmedi / Uygulanmadı** ya da yeşil **Güncel / Uygulandı** etiketi koyar.
- **Testleri çalıştır** düğmesi Web Test Uygulamasını çalıştırır ve sonuçları pakete kaydeder.

Kullanıcı uygulamayı kurmadıysa paket yine işe yarar. JSON'u açıp dosyaları elle alabilir. Uygulamanın kurulumu eklentinin README dosyasında anlatılıyor.

## 5. Test aracı (isteğe bağlı)

Kullanıcının bilgisayarında aşağıdaki API'yi sunan bir yerel test aracı varsa testler oradan çalıştırılır. Adresi uygulamadaki Ayarlar → Genel → Web Test adresi alanındadır (varsayılan `http://127.0.0.1:8765`). Böyle bir araç yoksa bu bölümü atla, testleri sorulursa tarayıcı araçlarıyla yap.

- API: `GET /api/tests`, `POST /api/tests/bulk {tests}`, `POST /api/run {ids, title}` → `{runId, total}`, `GET /api/status` → `{running, summary, results[]}`, `GET /api/settings` / `POST /api/settings` (değişkenler; API anahtarı gibi gizli alanlara dokunma, ayarları kaydederken GET ile gelen nesnenin tamamını geri gönder).
- Test şeması: `{name, group, enabled, url, steps:[{type, selector, value}], checks:{finalStatus, mustNotRedirect, selectorVisible, textContains, noConsoleErrors, ...}}`.
- Her paket için ortam başına (CANLI / TEST / LOKAL) test ekle, `group` olarak paket id'sini kullan. Adresler için `{{DEGISKEN}}` kullan, adres bilinmiyorsa testi `enabled:false` ekle.
- **Canlıda sadece okuyan testler** çalıştır. Form gönderen ya da veri değiştiren adımlar yalnızca test ve lokal ortamda olabilir.
- Uygulama kapalıysa bunu söyle. Okuyan kontrolleri tarayıcı araçlarıyla yapıp sonucu kullanıcıya yaz.

## 6. Kullanıcıya cevap

Kısa yaz: paketin adı, kaç dosyanın değiştiği, netleşmesi gerekenler. Projeye bir şey yazılmadığını ve kodun derlenmediğini belirt. Uygulamada Yenile'ye basmasını söyle. Kullanıcı "kontrol et" derse projeyi yeniden okuyup hangi değişikliklerin uygulanmadığını söyle.
