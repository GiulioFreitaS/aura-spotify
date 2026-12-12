# AURA · Changelog

**English** · [Português](CHANGELOG.pt-BR.md) · [Installation](README.md#installation)

## December 12, 2026 · Your library in immersive mode

**v2026.12.12** · Open a playlist, pick a song, and get back to the record. Your queue and playback controls stay within reach the whole time.

![A playlist in AURA with its artwork behind the title and the current track highlighted](docs/media/aura-banner.jpg)

### Pick a cover

Open **Library** to browse saved albums and playlists. Use the filters to narrow the grid, then choose a cover to see the tracks. The artwork fills the header behind the title. If the image is missing, the title and controls still work.

![AURA Library with All, Albums and Playlists filters](docs/media/aura-library.jpg)

### Go straight to your favorites

**Liked Songs** now opens in the center panel. Pick a song to play it. The highlighted row follows the current track as you listen.

![Liked Songs in the center panel with the live queue on the right](docs/media/aura-liked-songs.jpg)

| To do this | Use |
| --- | --- |
| Return to the same place in the grid | **Back** or **Esc** from a track list |
| Jump back to the record | **Now playing** |
| Leave immersive mode immediately | **Exit** |

### Motion and lyrics

- The record, title, navigation, and queue enter in sequence over about a second. **Reduce motion** skips the entrance.
- Playlist covers now expand into the desktop header just like album covers. Returning to the previous page reverses the motion when the original card is visible.
- Timed lyrics follow the next word or line cue and resync after you seek or pause.

### Performance and fixes

- The library loads **32 items per page** and loads thumbnails as they approach the screen.
- The queue reuses unchanged rows. A new song can slide in without rebuilding the list.
- AURA skips desktop layout scans while Spotify is hidden and stops scheduling lyric highlights when you leave the lyrics view.
- Keyboard input no longer draws a box around the song title. Interactive controls keep their focus indicators.
- Switching views discards late results from the previous list. If a request fails, **Try again** reloads that page.

**Get the update** · Check **Marketplace → Installed** or follow the [manual update guide](README.md#updating).

*Screenshots use demo tracks and a custom wallpaper. The covers use [Webb’s Cosmic Cliffs](https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/) by NASA, ESA, CSA, and STScI.*
