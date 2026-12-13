<a name="top"></a>

<p align="center">
  <a href="docs/media/after-hours/AURA-After-Hours.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/after-hours/rooftop-cover.png">
    <img src="docs/media/after-hours/rooftop.webp" width="100%" alt="AURA After Hours. An apartment door opens onto a rooftop listening room. Beyond the turntable, a vinyl moon rises over São Paulo.">
  </picture></a><br>
  <a href="docs/media/after-hours/AURA-After-Hours.mp4">Play the short film with sound</a> · 0:13 · Original jazz score
</p>

<p align="center">
  <strong>AURA After Hours</strong> · A record player for Spotify desktop.<br>
  Put your favorite cover on the turntable. Keep the queue close and the lyrics in sight.
</p>

<p align="center">
  <a href="#installation"><strong>Install AURA</strong></a>　·　<a href="#side-a">Side A</a>　·　<a href="#side-b">Side B</a>　·　<a href="#cinema-mode">Cinema</a>　·　<a href="#wallpaper">Wallpaper</a>　·　<a href="#updating">Updates</a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.pt-BR.md">Português</a> · <a href="README.tr.md">Türkçe</a>
</p>

[![Magnolia by Playboi Carti on the turntable with Up next on the right](docs/media/after-hours/screens/vinyl.png)](docs/media/after-hours/screens/vinyl.png)

## Installation

**Windows · macOS · Linux**　 /　 [What's new](CHANGELOG.md)　 /　 [Manual setup](#advanced-setup)

1. Set up [Spicetify and Marketplace](https://spicetify.app/docs/getting-started/) for Spotify desktop.
2. Open **Marketplace → Themes** and look for **AURA After Hours** by **GiulioFreitaS**. Install the theme and allow its JavaScript to load the player and settings.
3. Play a song. Click the **record in the playback bar** or press <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>A</kbd> to open immersive mode. On Mac, use <kbd>Control</kbd> + <kbd>Option</kbd> + <kbd>A</kbd>.


<details>
<summary><strong>Marketplace asks for current_theme to be set to marketplace</strong></summary>

If you want Marketplace to manage your theme, run these commands in a terminal, then reopen the Themes tab. This switches away from your current manual theme.

```sh
spicetify config current_theme marketplace
spicetify apply
```

[Spicetify CLI](https://spicetify.app/docs/cli/commands)

</details>

<a name="gallery"></a>
<a name="side-a"></a>

![Side A — The turntable. Vinyl and library.](docs/media/after-hours/side-a.svg)

### A1　Set the room

Click the **gear** in the top bar. Choose **Scene and color → Choose image** to put your own wallpaper behind the glass. Try the [view from the cover](#wallpaper), or select **Use album cover** to let each track set the mood.

Adjust **Panel transparency** to let more of the picture through. The **disc beside the gear** switches the floating panels on and off.

| Home | Settings |
| :---: | :---: |
| [![Floating glass panels over a custom wallpaper](docs/media/after-hours/screens/desktop.png)](docs/media/after-hours/screens/desktop.png) | [![Wallpaper, panel transparency and layout controls in AURA Settings](docs/media/after-hours/screens/settings.png)](docs/media/after-hours/screens/settings.png) |

### A2　Pick a record

Open **Library** in immersive mode. Filter by **Albums** or **Playlists**, pick a cover and choose a track. **Liked Songs** takes you straight to your favorites. Choose a song in **Up next** to skip ahead.

| Immersive library | Album view on desktop |
| :---: | :---: |
| [![Album and playlist covers in the immersive library](docs/media/after-hours/screens/library.png)](docs/media/after-hours/screens/library.png) | [![NITROUS by Don Toliver with the wallpaper visible through the track list](docs/media/after-hours/screens/album.png)](docs/media/after-hours/screens/album.png) |

<a name="side-b"></a>

![Side B — After dark. Lyrics and cinema.](docs/media/after-hours/side-b.svg)

### B1　Follow the words

Open **Lyrics** to swap the queue for the current verse. If the words come in a little early or late, use **− / +** to shift them in 0.1 second steps. Click the timing value to reset it.

[![AURA showing a highlighted verse alongside the record](docs/media/after-hours/screens/lyrics.png)](docs/media/after-hours/screens/lyrics.png)

<a name="cinema-mode"></a>

### B2　Watch the video

When Spotify offers a music video on **this computer**, click **Cinema mode** under the song title. Click **Lyrics** for a wider picture or bring the words back beside the video. Move the pointer to reveal the controls. **Back to vinyl** or <kbd>Esc</kbd> takes you back to the record.

[![Magnolia in Cinema mode with synced lyrics beside the video](docs/media/after-hours/screens/cinema.png)](docs/media/after-hours/screens/cinema.png)

> **Long intro?** Click **First line now** as you hear the first line. AURA remembers the timing for that video separately from the audio track.

<details>
<summary>Why is Cinema mode missing?</summary>

Check for **Switch to video** in Spotify. If you're playing on a phone through Spotify Connect, select this computer first. A looping Canvas or a video podcast won't enable Cinema mode.

</details>

<a name="wallpaper"></a>

## After Hours wallpaper

From the sofa, the grooves on the record reach all the way to the moon.

[![A cat on the sofa watches the São Paulo skyline across a lamplit rooftop listening room](docs/media/after-hours/rooftop.png)](docs/media/after-hours/rooftop.png)

**[Open the full-size wallpaper](docs/media/after-hours/rooftop.png)** · [Original window view](docs/media/after-hours/after-hours.png) · Save the PNG, then select it in **Settings → Scene and color → Choose image**. For a warm glow like the lamp, try the accent color `#FF9956`.

## Using AURA

<details>
<summary><strong>Controls and shortcuts</strong></summary>


| I want to… | Where to go |
| --- | --- |
| Change the wallpaper | **Settings → Scene and color → Choose image**. Switch back with **Use album cover**. |
| See more of the background | Raise **Panel transparency**. The slider changes both layouts. |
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

<details>
<summary><strong>Manual installation on Windows</strong></summary>

#### 1. Set up Spotify and get AURA

Open Spotify and sign in. Install Spicetify using its Windows guide, then reopen PowerShell so the command is available. [Install Spicetify on Windows](https://spicetify.app/docs/getting-started#windows)

[Download the AURA ZIP](https://github.com/GiulioFreitaS/aura-spotify/archive/refs/heads/main.zip) and extract it, or clone the repository.

```powershell
git clone https://github.com/GiulioFreitaS/aura-spotify.git
Set-Location .\aura-spotify
```

To keep the compatible version, [block automatic updates](#spotify-updates) before quitting Spotify. Apply the protection as soon as the tested build is installed.

Open PowerShell in the folder containing `README.md`, `Themes`, and `Extensions`. Run `spicetify` to generate the configuration. On a fresh install, back up the original Spotify client. If you already use Spicetify, use your existing backup. [Spicetify CLI commands](https://spicetify.app/docs/cli/commands)

```powershell
spicetify --version
spicetify
spicetify backup
```

#### 2. Apply AURA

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

</details>

<details>
<summary><strong>Reapply Spicetify or manage Spotify updates on Windows</strong></summary>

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

</details>

<details>
<summary><strong>Development · Project structure and local tests</strong></summary>

| Folder | Contents |
| --- | --- |
| [Themes/AURA](Themes/AURA) | Theme styles and colors |
| [Extensions](Extensions) | Player integration, animations, and lyrics |
| [Windows](Windows) | Launcher and Spotify version protection for Windows |
| [tests](tests) | Lyrics and Marketplace UI tests |

The root manifest points to the theme, palette, preview, and bundled script that GitHub Pages serves to Marketplace.

Run the checks from the project root with Node.js 22 or later.

```sh
npm ci
npm test
npm run build:marketplace
npx playwright install chromium
npm run test:marketplace
```

In Spotify, change tracks and check the record, queue, and lyrics. Pick a local image and switch back to the album cover. See the [Portuguese decision log](docs/DECISOES.md).

</details>

## Credits

AURA is an independent customization for Spotify desktop. Lyrics come from Spotify or LRCLIB. The lyrics module includes js-yaml. [Spicetify](https://spicetify.app/) · [LRCLIB](https://lrclib.net/) · [js-yaml license](Extensions/aura-lyrics/LICENSE-js-yaml.txt)

[Back to the cover](#top) · [Original animated artwork](docs/media/aura.gif) · [Report an issue](https://github.com/GiulioFreitaS/aura-spotify/issues)
