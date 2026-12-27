# AURA · Changelog

**English** · [Português](pt-BR/CHANGELOG.md) · [Installation](../README.md#installation)

## December 27, 2026 · AURA 2.0 — After Hours

**🇺🇸 English · AURA 2.0 · v2026.12.27**
**12 new features and performance improvements**

1. **AURA Startup** — The logo turns into five panels as Spotify loads. Click to skip.
2. **Ambient Sync** — The cover colors light up the room and the record’s edge.
3. **Vinyl Exchange** — Watch one record slide out and the next take its place.
4. **Album Experience** — The sleeve opens beside the tracks, with the artwork behind it. Go back to reverse the animation.
5. **Floating Vinyl** — Click the spinning record at the bottom right to fly into immersive mode.
6. **Lyrics Spotlight** — Lyrics glide through the center panel, with the track on the right.
7. **Karaoke Ball** — A dot bounces from word to word. Timing is estimated for line-synced lyrics.
8. **AURA Scenes** — Save up to six looks with your wallpaper, colors, fonts and effects.
9. **Focus Mode** — Hide both side panels. Press Esc to bring them back.
10. **Mini Player** — Drag it by the title or pop it out on supported clients.
11. **Music Journey** — See listening time, track and artist counts, and your top three this session.
12. **Sleep Mode** — Set 1–180 minutes. Volume fades over the last 30 seconds and returns after a confirmed pause.

**Polish** — Less work in the background, faster transparency recovery after Alt+Tab, smoother startup, individual effect switches, improved queue layout and keyboard focus. Clicking lyrics keeps the ball and verses moving.

## December 17, 2026 · AURA — In Motion · Hotfix

**v2026.12.17.1** · Bug fixes and stability improvements.

- **Vinyl** — Keeps spinning when player or Cinema device state cannot be read.
- **Library** — Fixed album and playlist opening and return animations.
- **Artwork** — Missing covers and incomplete metadata no longer block transitions.
- **Queue** — Fixed animation interruptions during playback updates.
- **Lyrics** — Retains the last valid position during temporary sync failures.
- **Navigation** — Animations recover automatically after Spotify history errors.
- **Visual effects** — Cleans up temporary elements if animations fail.
- **Player** — Individual control failures no longer interrupt other animations.

## December 17, 2026 · AURA — In Motion

**v2026.12.17** · Open an album and a vinyl record tinted to match the artwork slips out of its sleeve and spins into place beside the tracks. Open a playlist and the covers fan out. Head back to your Library and the motion reverses.

- Browse a redesigned Library and Liked Songs, with simpler page controls. Album and playlist views pair a spinning record with high-resolution artwork.
- A sliding highlight follows you through the immersive menu. Pages and tabs ease into view, and buttons catch the light as you move the pointer or press down.
- The play queue has a new layout. AURA also batches pointer updates and respects reduced motion.

## December 16, 2026 · Performance

**v2026.12.16** · The Marketplace download for the AURA script is 38% smaller, down from 338 KB to 210 KB before compression.

- During playback, AURA groups rapid progress events and uses the latest position to update the player. Pausing, changing songs and seeking while paused still update immediately.
- In a simulated burst of 1,200 progress events, AURA read the track duration 15 times instead of 2,400. The progress bar reached the same final position.

## December 14, 2026 · Typography

**v2026.12.14** · Open **Settings → Typography** to try 12 typefaces on the song that's playing. Shrikhand is the new default. Pick Georgia for the original look.

- Set the title size from 70% to 130%. AURA remembers your choice and fits long titles beside the record.
- Only the selected web font loads. If the download fails, the player uses Georgia.
- Fixed a freeze when a title fell between two font sizes.

[Preview the typography controls](media/after-hours/screens/typography.png)

## December 13, 2026 · Cinema Mode

**v2026.12.13** · Play a track on this computer and open immersive mode. If Spotify offers its music video, **Cinema mode** appears under the title. Tracks without a clip keep the vinyl view.

- **Watch with lyrics.** The player uses Spotify's own video and playback clock. Hide the lyrics for a wider frame, then bring them back with one click. **Esc** restores the record and your previous lyrics layout.
- **Sync a long intro.** AURA looks for the video's own timed lyrics first. If the words still come in early, click **First line now** when you hear the first line. AURA remembers the adjustment for that clip and keeps your audio timing separate.
- **Read longer titles.** The vinyl view sizes the title to fit the space beside the record. The desktop search bar opens more smoothly, and the clock appears beside your profile when there’s room.
- **Reveal window controls on Windows.** Move the pointer to the top of Spotify or press **Tab** to bring back minimize, maximize and close.
- **Spotify Connect fix.** Cinema Mode now checks which device is playing. If your phone is active, choose this computer in Spotify's device picker. Switching windows while a clip loads no longer uses up the loading timeout.
- **Open settings from the desktop.** Use the gear in the top bar or **AURA · Settings** in the profile menu. Wallpaper and glass settings apply across both views.
- **Keep your place in Liked Songs.** Starting a song from the immersive catalog keeps Spotify in your collection, including across pages. Shuffle and manually queued songs still affect what plays next.
- **Start without pressing Esc.** AURA leaves the library in the state you chose. The playback progress animation also runs separately from the glass panels to reduce flicker.

[Installation and controls](../README.md#installation) · [Screenshots](../README.md#gallery)

## December 12, 2026 · Your library in immersive mode

**v2026.12.12** · Open a playlist, pick a song, and get back to the record. Your queue and playback controls stay within reach the whole time.

![A playlist in AURA with its artwork behind the title and the current track highlighted](media/archive/aura-banner.jpg)

### Pick a cover

Open **Library** to browse saved albums and playlists. Use the filters to narrow the grid, then choose a cover to see the tracks. The artwork fills the header behind the title. If the image is missing, the title and controls still work.

![AURA Library with All, Albums and Playlists filters](media/archive/aura-library.jpg)

### Go straight to your favorites

**Liked Songs** now opens in the center panel. Pick a song to play it. The highlighted row follows the current track as you listen.

![Liked Songs in the center panel with the live queue on the right](media/archive/aura-liked-songs.jpg)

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

**Get the update** · Check **Marketplace → Installed** or follow the [manual update guide](guide.md#updating).

*Screenshots use demo tracks and a custom wallpaper. The covers use [Webb’s Cosmic Cliffs](https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/) by NASA, ESA, CSA, and STScI.*
