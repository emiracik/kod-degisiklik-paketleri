# Kod Değişiklik Paketleri

Claude'un önerdiği kod değişikliklerini projenize dokunmadan, ayrı bir klasöre "paket" olarak yazmasını sağlayan eklenti.

## Kurulum

Claude Code:

```
/plugin install kod-degisiklik-paketleri --marketplace emiracik/kod-degisiklik-paketleri
```

1. **Eklenti:** Claude masaüstü uygulamasında Ayarlar → Eklentiler (Plugins) bölümünden bu zip'i yükleyin (ya da depo kökündeki README'deki gibi depoyu pazar olarak ekleyin).
2. **Uygulama (Windows):** `KodPaketleri-Uygulama.zip` dosyasını örneğin `Belgeler\KodPaketleri\app` klasörüne açın ve `Kod Degisiklik Paketleri.exe`'yi çalıştırın. İlk açılışta paketlerin tutulacağı klasörü sorar (ör. `Belgeler\KodPaketleri`). Açıkken görev çubuğundaki simgeye sağ tıklayıp sabitleyebilirsiniz.
   - Exe imzasız olduğu için Windows "kişisel bilgisayarınızı korudu" diyebilir: "Ek bilgi" → "Yine de çalıştır".
3. **Claude'a izin:** Claude'un paket klasörüne yazabilmesi ve projenizi okuyabilmesi için bu iki klasörü Claude'a bağlayın.

## Kullanım

- Claude'a projenizdeki bir değişikliği isteyin ("projede değişiklik yapma, paket hazırla" demeniz yeterli). İlk seferde proje klasörünü ve paket klasörünü sorar, sonra hatırlar.
- Üstteki **proje kutusundan** bir proje seçince o projenin paketleri ve **Proje özeti** (yapılanlar, uygulanmayanlar, son testler) görünür.
- **Ayarlar**: projeler (ad, klasör, canlı/test/lokal adres), paket klasörü ve Web Test adresi.
- Uygulamada **Yenile**: paketleri yeniden yükler ve projenizi okuyup her değişikliğin yanına "Uygulandı / Uygulanmadı" yazar.
- **Değişiklik geçmişi**: her düzeltme saatiyle kaydedilir; tıklayınca sadece o düzeltmenin farkı görünür.
- **Testleri çalıştır**: bilgisayarınızda uyumlu bir yerel test aracı açıksa (adresi Ayarlar'da) paketin testlerini çalıştırır. İsteğe bağlıdır.

## Gizlilik

Eklenti hiçbir yere veri göndermez. Claude projenizdeki dosyaları yalnızca okur ve paketleri sizin seçtiğiniz klasöre yazar. Uygulama yalnızca bilgisayarınızda, 127.0.0.1 adresinde çalışır; isteğe bağlı test aracı da sizin girdiğiniz yerel adrese bağlanır.

## Lisans

MIT. Ayrıntılar `LICENSE` dosyasında.

## Kaynak

Uygulamanın kaynağı (Electron) eklentinin değil, deponun `uygulama` klasöründe: https://github.com/emiracik/kod-degisiklik-paketleri/tree/main/uygulama. Derlemek için: `npm install` ve `npx electron-builder --win dir --x64`.
