# Kod Değişiklik Paketleri

Claude'un önerdiği kod değişikliklerini projenize dokunmadan ayrı bir klasöre "paket" olarak yazan Claude eklentisi ve bu paketleri gösteren Windows uygulaması.

## 1. Eklentiyi kurun

**Claude Code (terminal veya masaüstü uygulamasındaki Code):**

```
/plugin marketplace add emiracik/kod-degisiklik-paketleri
/plugin install kod-degisiklik-paketleri@kod-paketleri
```

**Claude masaüstü / claude.ai (Eklentiler sayfası):** [`indir/kod-degisiklik-paketleri-eklenti.zip`](indir/kod-degisiklik-paketleri-eklenti.zip) dosyasını indirin (sağ üstteki indirme düğmesi), Eklentiler sayfasından "Eklenti yükle" ile seçin. Zip'i açmayın.

Depo gizliyse, kurabilmek için depoya davet edilmiş olmanız gerekir.

## 2. Uygulamayı kurun (Windows)

1. [Releases](../../releases/latest) sayfasından `KodPaketleri-Uygulama.zip` dosyasını indirin.
2. `Belgeler\KodPaketleri\app` klasörüne açın ve `Kod Degisiklik Paketleri.exe`'yi çalıştırın.
3. İlk açılışta paketlerin tutulacağı klasörü seçin (önerilen: `Belgeler\KodPaketleri`).
4. Exe imzasız olduğu için Windows uyarı verebilir: "Ek bilgi" → "Yine de çalıştır".

## 3. Kullanım

- Claude'a projenizdeki bir değişikliği isteyin, "projede değişiklik yapma, paket hazırla" deyin. İlk seferde proje klasörünü ve paket klasörünü sorar, sonra hatırlar.
- Claude'un paket klasörüne yazabilmesi ve projenizi okuyabilmesi için bu iki klasöre izin verin.
- Uygulamada proje seçin, **Proje özeti**nde yapılanları ve uygulanmayanları görün. **Ayarlar**'dan projeleri ve adreslerini düzenleyin. **Yenile** projenizi okuyup "Uygulandı / Uygulanmadı" etiketlerini günceller.

## Güncelleme

Claude Code'da `/plugin marketplace update kod-paketleri`. Uygulama için Releases'ten yeni zip'i indirip `app` klasörünün üzerine açın (önce uygulamayı kapatın).

## Kaynak

Eklenti `plugins/kod-degisiklik-paketleri`, Windows uygulamasının kaynağı (Electron) `uygulama` klasöründe. Derlemek için `uygulama` içinde `npm install` ve `npx electron-builder --win dir --x64`.
