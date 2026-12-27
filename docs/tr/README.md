<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="../media/after-hours/rooftop-cover.png">
  <img src="../media/after-hours/rooftop.webp" alt="AURA After Hours" width="100%">
</picture>

[English](../../README.md) · [Português](../pt-BR/README.md) · **Türkçe**

<p align="center">
  <a href="https://discord.gg/XuTTMnUaJ3"><img src="../media/after-hours/discord.svg" width="248" alt="Discord sunucumuza katıl"></a>
</p>

**Spotify masaüstü için bir pikap. Oynatıcıdan çıkmadan albüm seç, şarkı sözlerini takip et ve klip izle.**

[Kurulum](#kurulum) · [Sinema modu](#sinema-modu) · [Kontroller](#kullanım) · [Galeri](#tanıtım) · [Güncelleme](#güncelleme) · [Kılavuz](guide.md) · [Yenilikler (EN)](../CHANGELOG.md)

![VOGUE çalarken AURA plağı, çalma sırası ve oynatma kontrolleri](../media/after-hours/screens/vinyl.png)

## Kurulum

Windows · macOS · Linux

1. Spotify masaüstü için [Spicetify ve Marketplace](https://spicetify.app/docs/getting-started/) kurulumunu tamamla.
2. **Marketplace → Themes** bölümünde **GiulioFreitaS** tarafından geliştirilen **AURA After Hours** temasını bul. Temayı yükle ve oynatıcı ile ayarlar için JavaScript dosyasına izin ver.
3. Bir şarkı çal. **Sağ alt köşedeki yüzen plak** simgesine tıkla veya **Ctrl + Alt + A** (Mac'te **Control + Option + A**) tuşlarına bas.

Üst çubuktaki **dişli** AURA ayarlarını açar. Yanındaki **plak** yüzen panelleri açıp kapatır.

**Ayarlar → AURA Scenes** bölümünde altı adede kadar görünüm kaydedebilirsin. Bir sahne uygulamak klavye kısayolunu, şarkı sözü zamanlamasını veya hareketi azaltma tercihini değiştirmez.

**Ayarlar → Efektler** bölümünde **Ambient Sync**, **Vinyl Exchange**, **Lyrics Spotlight** ve **Album Experience** özelliklerini ayrı ayrı açıp kapatabilirsin.

Sürükleyici modda **Odak modu**, **Esc** tuşuna basana kadar yan panelleri gizler. **Mini oynatıcı** Spotify üzerinde açılır. Taşımak için başlığı sürükle, geri dönmek için kapağa tıkla. Destekleyen istemcilerde ayrı pencerede açma düğmesi de görünür.

**Oturum** ay simgesine tıklayarak **Music Journey** bölümünü aç. Dinleme süreni, farklı parça ve ana sanatçı sayılarını ve en uzun süre dinlediğin üç parçayı görebilirsin. Takibi durdurabilir veya geçmişi silebilirsin. Oturum verileri Spotify kapanana ya da yeniden yüklenene kadar bellekte tutulur.

**Sleep Mode** süresini 1–180 dakika arasında ayarla. Yerel zamanlayıcı sürükleyici moddan çıkınca da çalışır. Son 30 saniyede Spotify’ın sesi kademeli olarak azalır. Bu sırada sesi elle değiştirmediysen, Spotify duraklatmayı onayladığında veya zamanlayıcıyı iptal ettiğinde ses eski düzeyine döner. Onay gelmezse ses düşük kalır. Spotify kapanınca ya da yeniden yüklenince zamanlayıcı sona erer.

Sleep Mode yalnızca Spotify müziğin bu bilgisayarda çaldığını doğruladığında başlar. Cihaz değiştirirsen zamanlayıcı durur. Başka bir pencereye geçtiğinde sürükleyici mod görsel güncellemeleri duraklatır ve döndüğünde kaldığın yere yetişir. Sinema modunda video görünür olduğu sürece eşzamanlama devam eder.

**Ayarlar → Şarkı sözleri** bölümünde **Karaoke topu** seçeneğini açıp kapatabilirsin. Top, varsa kelime zamanlarını takip eder. Yalnızca satır zamanları varsa sıçramalar tahminidir. Elle kaydırırken veya hareketi azaltma açıkken top gizlenir.

<details>
<summary><strong>Marketplace current_theme ayarını marketplace olarak değiştirmemi istiyor</strong></summary>

Temayı Marketplace üzerinden yönetmek istiyorsan aşağıdaki komutları terminalde çalıştırıp Themes sekmesini yeniden aç. Bu işlem elle seçtiğin temayı değiştirir.

```sh
spicetify config current_theme marketplace
spicetify apply
```

[Spicetify CLI](https://spicetify.app/docs/cli/commands)

</details>

## Sinema modu

Şarkıyı **bu bilgisayarda** çal. Spotify bir klip sunuyorsa şarkı adının altındaki **Sinema modu** düğmesine tıkla. Plağın yerini video alır ve arka plan kararır.

| Oynatıcı | İşlev |
| --- | --- |
| **Şarkı sözleri** | Daha geniş bir görüntü için sözleri gizle veya videonun yanına geri getir. |
| **İlk dize şimdi** | Uzun bir giriş yüzünden sözler erken görünüyorsa ilk dizeyi duyduğunda tıkla. AURA bu ayarı yalnızca bu klip için kaydeder. |
| **Fareyi hareket ettir** | Gizlenen oynatma kontrollerini geri getir. |
| **Plağa dön** veya **Esc** | Plağa ve önceki şarkı sözü düzenine geri dön. |

**Düğme görünmüyor mu?** Spotify'ın bu cihazda şarkı için video seçeneği sunduğunu kontrol et. Canvas döngüleri, görüntülü podcast'ler ve Spotify Connect ile telefonda çalan parçalar sinema modunu açmaz. Şarkı sözü zamanlaması parçaya bağlıdır.

## Kullanım

| İşlem | Nerede bulunur? |
| --- | --- |
| Arka planı değiştirme | **Ayarlar → Sahne ve renk → Görsel seç**. Eski haline dönmek için **Albüm kapağını kullan**. |
| Saydamlığı artırma | **Panel saydamlığı** iki görünümü de değiştirir. |
| Plak görünümünde başlığı değiştirme | [**Ayarlar → Tipografi**](../media/after-hours/screens/typography.png) bölümünde yazı tipini seç ve boyutu %70 ile %130 arasında ayarla. Uzun başlıklar otomatik olarak küçülür. Orijinal yazı tipi Georgia’dır. |
| Albüm veya çalma listesi seçme | **Kitaplığın → Albümler / Çalma listeleri**. Bir kapak ve ardından bir parça seç. |
| Beğenilen parçaları çalma | **Beğenilen Şarkılar** içinde bir parça seç. Spotify koleksiyondaki çalma sırasını kullanır. |
| İleri atlama | **Sıradakiler** bölümünden bir parça seç. Elle eklenen parçalar en üstte yer alır. |
| Şarkı sözlerini ayarlama | **Şarkı sözleri** altında **− / +** ile 0,1 saniyelik adımlarla ayarla. Sıfırlamak için değere tıkla. |
| Animasyonları azaltma | **Ayarlar → Hareketi azalt** seçeneğini aç. AURA sistem ayarlarını da kullanır. |
| Geri dönme | **Esc** bir adım geri götürür. **Şimdi çalıyor** plağa döner. **Çık** sürükleyici modu kapatır. |

<details>
<summary><strong>Pencere boyutu, diller ve şarkı sözü kaynakları</strong></summary>

Küçük pencerelerde AURA, duvar kâğıdını ve cam görünümünü korur. Açılı paneller ve yüzen gezinme çubuğu için pencereyi büyüt. AURA, Spotify'ın diline göre Türkçe, İngilizce veya Portekizce açılır. Diğer dillerde İngilizce kullanır.

AURA önce Spotify'daki eşzamanlı şarkı sözlerini arar. [LRCLIB](https://lrclib.net/docs) sorgusu için parça adı, sanatçı, albüm ve süreyi gönderir. Parçaya göre kelime veya satır zamanlaması, düz metin veya hiç söz olmayabilir. Zamanlamayı parça başına beş saniyeye kadar iki yönde ayarlayabilirsin.

</details>

## Tanıtım

Tam boyutta görmek için bir ekran görüntüsüne tıkla.

| Yüzen paneller | Masaüstünde Beğenilen Şarkılar |
| :---: | :---: |
| [![Yüzen paneller](../media/after-hours/screens/desktop.png)](../media/after-hours/screens/desktop.png) | [![Masaüstünde Beğenilen Şarkılar](../media/2026-12-13/liked-songs.png)](../media/2026-12-13/liked-songs.png) |
| **Sürükleyici modda kitaplık** | **Albüm kapağı ve parçalar** |
| [![Sürükleyici modda kitaplık](../media/after-hours/screens/library.png)](../media/after-hours/screens/library.png) | [![Albüm kapağı ve parçalar](../media/after-hours/screens/album.png)](../media/after-hours/screens/album.png) |

[![Eşzamanlı şarkı sözleri](../media/after-hours/screens/lyrics.png)](../media/after-hours/screens/lyrics.png)

## Güncelleme

**Marketplace → Installed** bölümünden AURA güncellemesini gördüğünde yükle ve Spotify'ı yeniden aç. Spotify güncellendiyse önce [Spicetify uyumluluğunu](https://github.com/spicetify/cli/releases) kontrol et.

Windows'ta elle yapılan bir kurulum için önce mevcut dosyalarını yedekle. Ardından Spicetify veri klasöründeki `Themes\AURA\user.css` ve `Extensions\aura.js` dosyalarını, ayrıca `Extensions\node_modules` altındaki `aura-lyrics` ve `aura-native` modüllerini güncelle. Güncellemeyi yüklemek için `spicetify apply` komutunu çalıştır. [Spicetify JavaScript modülleri](https://spicetify.app/docs/development/js-modules)

<details>
<summary><strong>Önceki kuruluma dönme</strong></summary>

Marketplace kurulumlarında AURA'yı **Installed** bölümünden kaldır.

Windows'ta elle yapılan kurulum için `$auraBackup` değişkenine kurulum sırasında yazdırılan yolu ata.

```powershell
Copy-Item -LiteralPath $auraBackup -Destination (spicetify -c).Trim() -Force -ErrorAction Stop
```

Önceki özelleştirmelerini yeniden yüklemek için `spicetify apply` komutunu çalıştır. AURA'yı kurmadan önce özgün Spotify istemcisini kullanıyorsan `spicetify restore` komutunu çalıştır. [Spicetify restore komutu](https://spicetify.app/docs/cli/commands#restore)

İleride gelecek Spotify güncellemelerine izin vermek için `.\Windows\Atualizacoes-AURA.ps1 unblock` komutunu çalıştır.

</details>

## Gelişmiş ayarlar

<details>
<summary><strong>Referans sürüm, uyumluluk ve testler</strong></summary>

| Platform | Spicetify 2.46.7'nin desteklediği Spotify sürümleri |
| --- | --- |
| Windows | 1.2.14 – 1.3.9 |
| Linux | 1.2.14 – 1.3.8 |
| macOS | 1.2.14 – 1.3.9 |

AURA'nın Spotify masaüstü uygulamasındaki test referansı **Windows'ta 1.3.9.2055** sürümüdür. Depodaki testler paketi ve arayüzü Windows, Linux ve macOS üzerinde Chromium ile sınar. [Spicetify 2.46.7 sürüm notları](https://github.com/spicetify/cli/releases/tag/v2.46.7)

</details>

<details>
<summary><strong>Windows'ta elle kurulum</strong></summary>

#### 1. Spotify'ı hazırla ve AURA'yı indir

Spotify'ı açıp oturum aç. Spicetify'ı Windows kılavuzuna göre kur, ardından komutun tanınması için PowerShell'i yeniden aç. [Windows'a Spicetify kurulumu](https://spicetify.app/docs/getting-started#windows)

[AURA ZIP dosyasını indirip](https://github.com/GiulioFreitaS/aura-spotify/archive/refs/heads/main.zip) klasöre çıkar veya depoyu klonla.

```powershell
git clone https://github.com/GiulioFreitaS/aura-spotify.git
Set-Location .\aura-spotify
```

Uyumlu sürümde kalmak için Spotify'dan çıkmadan önce [otomatik güncellemeleri engelle](#spotify-güncellemeleri). Test edilen sürüm kurulur kurulmaz korumayı uygula.

`README.md`, `Themes` ve `Extensions` öğelerini içeren klasörde PowerShell'i aç. Yapılandırmayı oluşturmak için `spicetify` komutunu çalıştır. Yeni bir kurulumda özgün Spotify istemcisini yedekle. Spicetify'ı zaten kullanıyorsan mevcut yedeğini kullan. [Spicetify CLI komutları](https://spicetify.app/docs/cli/commands)

```powershell
spicetify --version
spicetify
spicetify backup
```

#### 2. AURA'yı etkinleştir

Aşağıdaki bloğu proje klasöründe çalıştır. Blok, önceki yapılandırmanı tarihli bir dosyaya kaydeder. Daha sonra geri yükleyebilmek için ekrana yazdırılan yolu sakla.

```powershell
$auraData = (spicetify path userdata).Trim()
$auraConfig = (spicetify -c).Trim()

if (!(Test-Path -LiteralPath $auraConfig -PathType Leaf)) {
    throw 'Devam etmeden önce spicetify komutunu çalıştırarak config-xpui.ini dosyasını oluştur.'
}

$auraFiles = [ordered]@{
    '.\Themes\AURA'            = 'Themes\AURA'
    '.\Extensions\aura.js'     = 'Extensions\aura.js'
    '.\Extensions\aura-lyrics' = 'Extensions\node_modules\aura-lyrics'
    '.\Extensions\aura-native' = 'Extensions\node_modules\aura-native'
}

foreach ($auraRelativePath in $auraFiles.Values) {
    $auraTarget = Join-Path $auraData $auraRelativePath
    if (Test-Path -LiteralPath $auraTarget) {
        throw 'AURA zaten kurulu. Güncelleme bölümüne bak.'
    }
}

$auraBackupName = 'AURA-config-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff') + '.ini'
$auraBackup = Join-Path ([IO.Path]::GetTempPath()) $auraBackupName
Copy-Item -LiteralPath $auraConfig -Destination $auraBackup -ErrorAction Stop
Write-Output "Yapılandırma yedeği şuraya kaydedildi: $auraBackup"

foreach ($auraFile in $auraFiles.GetEnumerator()) {
    $auraTarget = Join-Path $auraData $auraFile.Value
    $auraParent = Split-Path -Parent $auraTarget
    New-Item -ItemType Directory -Path $auraParent -Force -ErrorAction Stop | Out-Null
    Copy-Item -LiteralPath $auraFile.Key -Destination $auraTarget -Recurse -ErrorAction Stop
}

spicetify config extensions aura.js
if ($LASTEXITCODE -ne 0) { throw 'AURA eklentisi etkinleştirilemedi.' }

spicetify config current_theme AURA color_scheme Vinil inject_css 1 replace_colors 1 expose_apis 1
if ($LASTEXITCODE -ne 0) { throw 'AURA teması seçilemedi.' }

spicetify apply
if ($LASTEXITCODE -ne 0) { throw 'AURA, Spotify''a uygulanamadı.' }
```

</details>

<details>
<summary><strong>Spicetify'ı tekrar uygulama veya Windows'ta Spotify güncellemelerini yönetme</strong></summary>

### Spotify güncellemeleri

Spotify güncellendikten sonra sürüm uyumluluğunu kontrol et ve Spicetify'ı yeniden uygula. [Spicetify güncellemeleri](https://spicetify.app/docs/getting-started#updating)

Windows'ta masaüstü istemcisi açılışta kendini güncelleyip Spicetify'ı yükleyen dosyaların üzerine yazabilir. Spotify'ı **1.3.9.2055** sürümünde tutmak için AURA klasöründe PowerShell ile şu komutu çalıştır.

```powershell
.\Windows\Atualizacoes-AURA.ps1 block
```

> Not: `Windows` klasöründeki betiklerin ekran iletileri Portekizcedir.

Engelleme, `%LOCALAPPDATA%\Spotify\Update` klasöründeki yerel izinleri kullanır. Spotify normal kısayoldan açıldığında ve Windows yeniden başlatıldıktan sonra da geçerlidir. Bekleyen bir güncelleme varsa betik, dosyalarını bitişikteki bir `Update-AURA-*` klasörüne kaydeder. [Spicetify güncelleme klasörü koruması](https://github.com/spicetify/cli/releases/tag/v3.0.0-beta.14)

| İşlem | Komut |
| --- | --- |
| Güncellemelerin engellenip engellenmediğini denetle | `.\Windows\Atualizacoes-AURA.ps1 status` |
| Otomatik güncellemelere yeniden izin ver | `.\Windows\Atualizacoes-AURA.ps1 unblock` |
| Güncellemeleri engelle ve Spotify'ı başlat | `.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes` |

### Spotify varsayılan düzenine dönerse

Spotify güncellendiyse masaüstü **1.3.9.2055** sürümünü geri yükle ve istemciyi yeniden başlatmadan önce güncellemeleri engelle. AURA'yı daha önce kurduysan başlatıcı, özelleştirmeyi yeniden uygulayıp Spotify'ı açabilir.

```powershell
.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes -Reaplicar
```

Elle yapılan bir kurulumu yeniden uygulamak için güncellemeleri engelleyip Spotify'ı kapattıktan sonra `spicetify apply` komutunu çalıştır.

</details>

<details>
<summary><strong>Geliştirme · Proje yapısı ve yerel testler</strong></summary>

| Klasör | İçerik |
| --- | --- |
| [Themes/AURA](../../Themes/AURA) | Tema stilleri ve renkleri |
| [Extensions](../../Extensions) | Oynatıcı entegrasyonu, animasyonlar ve şarkı sözleri |
| [Windows](../../Windows) | Windows için başlatıcı ve Spotify sürüm koruması |
| [tests](../../tests) | Şarkı sözü ve Marketplace arayüz testleri |

Kök dizindeki manifest dosyası; temayı, renk paletini, önizlemeyi ve GitHub Pages'in Marketplace'e sunduğu paketlenmiş betiği gösterir.

Testleri proje kök dizininde Node.js 22 veya üzeri bir sürümle çalıştır.

```sh
npm ci
npm test
npm run build:marketplace
npx playwright install chromium
npm run test:marketplace
```

Spotify'da parça değiştirip plağı, çalma sırasını ve şarkı sözlerini kontrol et. Yerel bir görsel seç, ardından albüm kapağına geri dön. [Portekizce karar günlüğüne](../pt-BR/DECISOES.md) de bakabilirsin.

</details>

## Katkıda bulunanlar ve kaynaklar

AURA, Spotify masaüstü uygulamasına yönelik bağımsız bir özelleştirmedir. Şarkı sözleri Spotify veya LRCLIB kaynağından gelir. Şarkı sözü modülü js-yaml içerir. [Spicetify](https://spicetify.app/) · [LRCLIB](https://lrclib.net/) · [js-yaml lisansı](../../Extensions/aura-lyrics/LICENSE-js-yaml.txt)
