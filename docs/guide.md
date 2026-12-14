# AURA After Hours

[English](../README.md) · [Português](pt-BR/README.md) · [Türkçe](tr/README.md) · [Türkçe kılavuz](tr/guide.md) · [Installation](../README.md#installation) · [Updates](#updating) · [Manual install](#manual-installation-on-windows)

## Marketplace

<details>
<summary><strong>Marketplace asks for current_theme to be set to marketplace</strong></summary>

If you want Marketplace to manage your theme, run these commands in a terminal, then reopen the Themes tab. This switches away from your current manual theme.

```sh
spicetify config current_theme marketplace
spicetify apply
```

[Spicetify CLI](https://spicetify.app/docs/cli/commands)

</details>

## Using AURA

<details>
<summary><strong>Controls and shortcuts</strong></summary>

| I want to… | Where to go |
| --- | --- |
| Change the wallpaper | **Settings → Scene and color → Choose image**. Switch back with **Use album cover**. |
| See more of the background | Raise **Panel transparency**. The slider changes both layouts. |
| Change the song title on the vinyl player | In **Settings → Typography**, choose a font and adjust the size from 70% to 130%. Long titles shrink to fit. Georgia is the original font. |
| Play an album or a playlist | **Library → Albums / Playlists**. Pick a cover, then a track. |
| Start from a favorite | **Liked Songs → track**. Spotify continues from your collection in the current playback order. |
| Skip ahead | Select a song in **Up next**. Manually queued songs appear first. |
| Adjust lyrics | In **Lyrics**, use **− / +** in 0.1 s steps. Select the offset to reset that song. |
| Tone down animations | Turn on **Reduce motion** in settings. AURA also follows your system preference. |
| Go back | **Esc** goes back one level. **Now playing** returns to the vinyl. **Exit** closes immersive mode. |
| Show the time | Turn on **Clock** in settings. The time also appears on the desktop bar when there's room. |
| Show window buttons on Windows | Move the pointer to the top of Spotify or press **Tab**. |

</details>

<details>
<summary><strong>Window sizes, languages and lyrics sources</strong></summary>

The player loads the selected web font from Fontsource via jsDelivr. The request contains the font name and style, not the song title. Georgia uses system fonts and also serves as a fallback when a download fails.

In a small window, AURA keeps the glass and wallpaper but uses Spotify's compact layout. Maximize the window for angled panels and floating navigation. AURA follows Spotify's language in English, Portuguese and Turkish, with English as the fallback.

AURA first looks for synced lyrics on Spotify. When it queries [LRCLIB](https://lrclib.net/docs), it sends the track title, artist, album and duration. Depending on the track you may see word timing, line timing, plain text or no lyrics. You can shift timing by up to five seconds per song.

</details>

## Updating

For a Marketplace install, open **Marketplace → Installed**, apply the AURA update when listed and reload Spotify. If Spotify itself just updated, check [Spicetify compatibility](https://github.com/spicetify/cli/releases) first.

For a manual install on Windows, back up your current files, then update `Themes\AURA\user.css`, `Extensions\aura.js`, and the `aura-lyrics` and `aura-native` modules under `Extensions\node_modules` in your Spicetify data folder. Run `spicetify apply` to load the update. [Spicetify JavaScript modules](https://spicetify.app/docs/development/js-modules)

<details>
<summary><strong>Restoring your previous setup</strong></summary>

For Marketplace installs, remove AURA After Hours under **Installed**.

For a manual install on Windows, set `$auraBackup` to the path printed during installation.

```powershell
Copy-Item -LiteralPath $auraBackup -Destination (spicetify -c).Trim() -Force -ErrorAction Stop
```

Run `spicetify apply` to reload your previous customizations. If you were using the original Spotify client before installing AURA, run `spicetify restore`. [Spicetify restore command](https://spicetify.app/docs/cli/commands#restore)

To allow future Spotify updates, run `.\Windows\Atualizacoes-AURA.ps1 unblock`.

</details>

## Advanced setup

<details>
<summary><strong>Windows reference build, version ranges and test coverage</strong></summary>

| Platform | Spotify versions supported by Spicetify 2.46.7 |
| --- | --- |
| Windows | 1.2.14 through 1.3.9 |
| Linux | 1.2.14 through 1.3.8 |
| macOS | 1.2.14 through 1.3.9 |

AURA's Spotify desktop test reference is **1.3.9.2055 on Windows**. The repository checks exercise the package and UI in Chromium on Windows, Linux, and macOS. [Spicetify 2.46.7 release notes](https://github.com/spicetify/cli/releases/tag/v2.46.7)

</details>

## Manual installation on Windows

### 1. Set up Spotify and get AURA

Open Spotify and sign in. Install Spicetify using its Windows guide, then reopen PowerShell so the command is available. [Install Spicetify on Windows](https://spicetify.app/docs/getting-started#windows)

[Download the AURA ZIP](https://github.com/GiulioFreitaS/aura-spotify/archive/refs/heads/main.zip) and extract it, or clone the repository.

```powershell
git clone https://github.com/GiulioFreitaS/aura-spotify.git
Set-Location .\aura-spotify
```

For optional Windows update controls, see [Spotify updates](#spotify-updates).

Open PowerShell in the folder containing `README.md`, `Themes`, and `Extensions`. Run `spicetify` to generate the configuration. On a fresh install, back up the original Spotify client. If you already use Spicetify, use your existing backup. [Spicetify CLI commands](https://spicetify.app/docs/cli/commands)

```powershell
spicetify --version
spicetify
spicetify backup
```

### 2. Apply AURA

Run this block from the project folder. It saves your previous configuration to a dated file. Keep the path it prints so you can restore that configuration later.

```powershell
$auraData = (spicetify path userdata).Trim()
$auraConfig = (spicetify -c).Trim()

if (!(Test-Path -LiteralPath $auraConfig -PathType Leaf)) {
    throw 'Run spicetify to generate config-xpui.ini before continuing.'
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
        throw 'AURA is already installed. See the Updating section.'
    }
}

$auraBackupName = 'AURA-config-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff') + '.ini'
$auraBackup = Join-Path ([IO.Path]::GetTempPath()) $auraBackupName
Copy-Item -LiteralPath $auraConfig -Destination $auraBackup -ErrorAction Stop
Write-Output "Configuration backup saved to $auraBackup"

foreach ($auraFile in $auraFiles.GetEnumerator()) {
    $auraTarget = Join-Path $auraData $auraFile.Value
    $auraParent = Split-Path -Parent $auraTarget
    New-Item -ItemType Directory -Path $auraParent -Force -ErrorAction Stop | Out-Null
    Copy-Item -LiteralPath $auraFile.Key -Destination $auraTarget -Recurse -ErrorAction Stop
}

spicetify config extensions aura.js
if ($LASTEXITCODE -ne 0) { throw 'Could not enable the AURA extension.' }

spicetify config current_theme AURA color_scheme Vinil inject_css 1 replace_colors 1 expose_apis 1
if ($LASTEXITCODE -ne 0) { throw 'Could not select the AURA theme.' }

spicetify apply
if ($LASTEXITCODE -ne 0) { throw 'Could not apply AURA to Spotify.' }
```

## Windows maintenance

### Spotify updates

After updating Spotify, check version compatibility and reapply Spicetify. [Updating Spicetify](https://spicetify.app/docs/getting-started#updating)

On Windows, the desktop client can update itself on launch and replace the files that load Spicetify. To keep Spotify at **1.3.9.2055**, run this command in PowerShell from the AURA folder.

```powershell
.\Windows\Atualizacoes-AURA.ps1 block
```

The block uses local permissions on `%LOCALAPPDATA%\Spotify\Update`. It applies when launching from the regular Spotify shortcut and after a Windows restart. If an update is already staged, the script saves its files in an adjacent `Update-AURA-*` folder. [Spicetify update folder protection](https://github.com/spicetify/cli/releases/tag/v3.0.0-beta.14)

| Action | Command |
| --- | --- |
| Check whether updates are blocked | `.\Windows\Atualizacoes-AURA.ps1 status` |
| Allow automatic updates again | `.\Windows\Atualizacoes-AURA.ps1 unblock` |
| Block updates and start Spotify | `.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes` |

### If Spotify returns to its default layout

If Spotify already updated, restore desktop version **1.3.9.2055** and block updates before restarting it. If you have already set up AURA, the launcher can reapply the customization and open Spotify.

```powershell
.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes -Reaplicar
```

To reapply a manual installation, run `spicetify apply` after blocking updates and closing Spotify.

## Development

| Folder | Contents |
| --- | --- |
| [Themes/AURA](../Themes/AURA) | Theme styles and colors |
| [Extensions](../Extensions) | Player integration, animations, and lyrics |
| [Windows](../Windows) | Launcher and Spotify version protection for Windows |
| [tests](../tests) | Lyrics and Marketplace UI tests |

The root manifest points to the theme, palette, preview, and bundled script that GitHub Pages serves to Marketplace.

Run the checks from the project root with Node.js 22 or later.

```sh
npm ci
npm test
npm run build:marketplace
npx playwright install chromium
npm run test:marketplace
```

In Spotify, change tracks and check the record, queue, and lyrics. Pick a local image and switch back to the album cover. See the [Portuguese decision log](pt-BR/DECISOES.md).
