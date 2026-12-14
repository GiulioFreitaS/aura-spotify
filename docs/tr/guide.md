# AURA After Hours

[English](../../README.md) · [Português](../pt-BR/README.md) · [Türkçe](README.md) · [English guide](../guide.md) · [Kurulum](README.md#kurulum) · [Güncelleme](#güncelleme) · [Elle kurulum](#windowsta-elle-kurulum)

## Marketplace

<details>
<summary><strong>Marketplace current_theme ayarını marketplace olarak değiştirmemi istiyor</strong></summary>

Temayı Marketplace üzerinden yönetmek istiyorsan aşağıdaki komutları terminalde çalıştırıp Themes sekmesini yeniden aç. Bu işlem elle seçtiğin temayı değiştirir.

```sh
spicetify config current_theme marketplace
spicetify apply
```

[Spicetify CLI](https://spicetify.app/docs/cli/commands)

</details>

## AURA'yı kullanma

<details>
<summary><strong>Kontroller ve kısayollar</strong></summary>

| İşlem | Nerede bulunur? |
| --- | --- |
| Arka planı değiştirme | **Ayarlar → Sahne ve renk → Görsel seç**. Eski haline dönmek için **Albüm kapağını kullan**. |
| Arka planı daha çok görme | **Panel saydamlığı** değerini yükselt. Kaydırıcı iki görünümü de değiştirir. |
| Plak görünümünde şarkı başlığını değiştirme | **Ayarlar → Tipografi** bölümünde yazı tipini seç ve boyutu %70 ile %130 arasında ayarla. Uzun başlıklar sığacak şekilde küçülür. Orijinal yazı tipi Georgia'dır. |
| Albüm veya çalma listesi çalma | **Kitaplığın → Albümler / Çalma listeleri**. Bir kapak, ardından bir parça seç. |
| Beğendiklerinden başlama | **Beğenilen Şarkılar → parça**. Spotify, koleksiyonundan geçerli çalma sırasıyla devam eder. |
| İleri atlama | **Sıradakiler** içinden bir şarkı seç. Elle sıraya eklenen şarkılar en üstte görünür. |
| Şarkı sözlerini ayarlama | **Şarkı sözleri** bölümünde **− / +** düğmeleriyle 0,1 saniyelik adımlarla ayarla. O şarkının ayarını sıfırlamak için değere tıkla. |
| Animasyonları azaltma | Ayarlarda **Hareketi azalt** seçeneğini aç. AURA sistem tercihini de izler. |
| Geri dönme | **Esc** bir seviye geri götürür. **Şimdi çalıyor** plağa döndürür. **Çık** sürükleyici modu kapatır. |
| Saati gösterme | Ayarlarda **Saat** seçeneğini aç. Yer olduğunda saat masaüstü çubuğunda da görünür. |
| Windows'ta pencere düğmelerini gösterme | İşaretçiyi Spotify'ın üst kısmına götür veya **Tab** tuşuna bas. |

</details>

<details>
<summary><strong>Pencere boyutu, diller ve şarkı sözü kaynakları</strong></summary>

Oynatıcı, seçilen web yazı tipini jsDelivr üzerinden Fontsource'tan yükler. İstek şarkı adını değil, yazı tipinin adını ve stilini içerir. Georgia sistem yazı tiplerini kullanır; indirme başarısız olduğunda da yedek olarak devreye girer.

Küçük pencerede AURA, cam görünümünü ve duvar kâğıdını korur ancak Spotify'ın kompakt düzenini kullanır. Açılı paneller ve yüzen gezinme çubuğu için pencereyi büyüt. AURA, Spotify'ın dilini İngilizce, Portekizce ve Türkçe olarak izler. Yedek dil İngilizcedir.

AURA önce Spotify'daki eşzamanlı şarkı sözlerini arar. [LRCLIB](https://lrclib.net/docs) sorgusunda parça adını, sanatçıyı, albümü ve süreyi gönderir. Parçaya göre kelime zamanlaması, satır zamanlaması, düz metin görebilir veya hiç söz bulamayabilirsin. Zamanlamayı şarkı başına beş saniyeye kadar kaydırabilirsin.

</details>

## Güncelleme

Marketplace kurulumunda **Marketplace → Installed** bölümünü aç, listelenmişse AURA güncellemesini uygula ve Spotify'ı yeniden yükle. Spotify'ın kendisi yeni güncellendiyse önce [Spicetify uyumluluğunu](https://github.com/spicetify/cli/releases) kontrol et.

Windows'ta elle yapılan bir kurulum için önce mevcut dosyalarını yedekle. Ardından Spicetify veri klasöründeki `Themes\AURA\user.css` ve `Extensions\aura.js` dosyalarını, ayrıca `Extensions\node_modules` altındaki `aura-lyrics` ve `aura-native` modüllerini güncelle. Güncellemeyi yüklemek için `spicetify apply` komutunu çalıştır. [Spicetify JavaScript modülleri](https://spicetify.app/docs/development/js-modules)

<details>
<summary><strong>Önceki kuruluma dönme</strong></summary>

Marketplace kurulumlarında AURA After Hours'u **Installed** bölümünden kaldır.

Windows'ta elle yapılan kurulum için `$auraBackup` değişkenine kurulum sırasında yazdırılan yolu ata.

```powershell
Copy-Item -LiteralPath $auraBackup -Destination (spicetify -c).Trim() -Force -ErrorAction Stop
```

Önceki özelleştirmelerini yeniden yüklemek için `spicetify apply` komutunu çalıştır. AURA'yı kurmadan önce özgün Spotify istemcisini kullanıyorsan `spicetify restore` komutunu çalıştır. [Spicetify restore komutu](https://spicetify.app/docs/cli/commands#restore)

İleride gelecek Spotify güncellemelerine izin vermek için `.\Windows\Atualizacoes-AURA.ps1 unblock` komutunu çalıştır.

</details>

## Gelişmiş ayarlar

<details>
<summary><strong>Windows referans sürümü, sürüm aralıkları ve test kapsamı</strong></summary>

| Platform | Spicetify 2.46.7'nin desteklediği Spotify sürümleri |
| --- | --- |
| Windows | 1.2.14 – 1.3.9 |
| Linux | 1.2.14 – 1.3.8 |
| macOS | 1.2.14 – 1.3.9 |

AURA'nın Spotify masaüstü uygulamasındaki test referansı **Windows'ta 1.3.9.2055** sürümüdür. Depodaki testler paketi ve arayüzü Windows, Linux ve macOS üzerinde Chromium ile sınar. [Spicetify 2.46.7 sürüm notları](https://github.com/spicetify/cli/releases/tag/v2.46.7)

</details>

## Windows'ta elle kurulum

### 1. Spotify'ı hazırla ve AURA'yı indir

Spotify'ı açıp oturum aç. Spicetify'ı Windows kılavuzuna göre kur, ardından komutun tanınması için PowerShell'i yeniden aç. [Windows'a Spicetify kurulumu](https://spicetify.app/docs/getting-started#windows)

[AURA ZIP dosyasını indirip](https://github.com/GiulioFreitaS/aura-spotify/archive/refs/heads/main.zip) klasöre çıkar veya depoyu klonla.

```powershell
git clone https://github.com/GiulioFreitaS/aura-spotify.git
Set-Location .\aura-spotify
```

İsteğe bağlı Windows güncelleme denetimleri için [Spotify güncellemeleri](#spotify-güncellemeleri) bölümüne bak.

`README.md`, `Themes` ve `Extensions` öğelerini içeren klasörde PowerShell'i aç. Yapılandırmayı oluşturmak için `spicetify` komutunu çalıştır. Yeni bir kurulumda özgün Spotify istemcisini yedekle. Spicetify'ı zaten kullanıyorsan mevcut yedeğini kullan. [Spicetify CLI komutları](https://spicetify.app/docs/cli/commands)

```powershell
spicetify --version
spicetify
spicetify backup
```

### 2. AURA'yı uygula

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

## Windows bakımı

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

## Geliştirme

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
