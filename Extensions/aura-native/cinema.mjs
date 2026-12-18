const VIDEO = "switch-to-video";
const AUDIO = "switch-to-audio";

function songId(track) {
  return track?.metadata?.["save_track.uri"] || track?.uri;
}

// A Canvas, a video podcast and a music video are different Spotify features.
// Only offer the latter when the current device can actually switch.
export function videoMode(state) {
  const item = state?.item ?? state?.track;
  if (!item?.uri?.startsWith("spotify:track:") || !Array.isArray(state.signals)) return null;
  const action = state.signals.includes(AUDIO) ? AUDIO : VIDEO;
  if (!state.signals.includes(action) || state.restrictions?.disallowSignals?.[action]) return null;
  return action === AUDIO ? "video" : "audio";
}

// Display Spotify's own surface in the top layer. The player keeps its DOM
// parent, media session, decoder and clock throughout the transition.
function project(surface, screen, dialog) {
  if (surface.hasAttribute("popover")) throw Error("Video surface already in use");
  const position = () => {
    const { left, top, width, height } = screen.getBoundingClientRect();
    for (const [key, value] of Object.entries({ left, top, width, height })) {
      surface.style.setProperty("--aura-video-" + key, value + "px");
    }
  };
  const resize = new ResizeObserver(position);
  function release() {
    resize.disconnect();
    dialog.removeEventListener("scroll", position);
    window.removeEventListener("resize", position);
    if (surface.matches(":popover-open")) surface.hidePopover();
    surface.removeAttribute("popover");
    surface.removeAttribute("data-aura-video");
    for (const key of ["left", "top", "width", "height"]) surface.style.removeProperty("--aura-video-" + key);
  }
  try {
    surface.setAttribute("popover", "manual");
    surface.setAttribute("data-aura-video", "");
    position();
    surface.showPopover();
    resize.observe(screen);
    resize.observe(dialog);
    window.addEventListener("resize", position);
    dialog.addEventListener("scroll", position, { passive: true });
    return { surface, position, release };
  } catch (error) {
    release();
    throw error;
  }
}

export function createCinema({ dialog, ui, getPlayer, getConnect, readState, setView, signal }) {
  let session;
  let projected;
  let timeout;
  let restoreTimer;
  let lastSong;
  const supportsPopover = typeof HTMLElement.prototype.showPopover === "function";

  function deviceUnavailable() {
    // The phone can advertise switch-to-video even when the desktop has no video.
    try {
      const connect = getConnect();
      const device = connect?.getActiveDevice?.() ?? connect?.getConnectState?.()?.activeDevice;
      return device?.isLocal === false;
    } catch {
      // Wait for Connect to recover without interrupting audio playback or sending video signals.
      return true;
    }
  }

  function availableMode(state) {
    // Spicetify can finish wiring the native APIs after the theme mounts.
    if (!supportsPopover || typeof getPlayer()?.sendSignal !== "function") return null;
    const mode = videoMode(state);
    return mode && !deviceUnavailable() ? mode : null;
  }

  function restoreAudio(previous) {
    const state = readState();
    if (session || songId(state?.item ?? state?.track) !== previous.song || availableMode(state) !== "video") return false;
    const onError = () => { if (!session && lastSong === previous.song) ui.cinemaError.hidden = false; };
    try {
      Promise.resolve(getPlayer().sendSignal(AUDIO)).catch(onError);
    } catch { onError(); }
    return true;
  }

  function leave(restore = true) {
    if (!session) return;
    const previous = session;
    session = undefined;
    clearTimeout(timeout);
    projected?.release();
    projected = undefined;
    setView(false);
    if (!restore || !previous.switched || restoreAudio(previous)) return;
    // Esc can arrive before Spotify has acknowledged the switch.
    if (!previous.started && !signal.aborted) {
      restoreTimer = setTimeout(() => restoreAudio(previous), 1500);
    }
  }

  function fail(attempt) {
    if (session !== attempt) return;
    if (deviceUnavailable()) return leave(false);
    leave();
    ui.cinemaError.hidden = false;
  }

  function watchLoading() {
    clearTimeout(timeout);
    // Spotify may suspend video loading and AURA stops observing the player
    // while the window is hidden. Give the new surface time to mount on return.
    if (session && !projected && !document.hidden) timeout = setTimeout(fail, 12_000, session);
  }

  function sync(state) {
    const mode = availableMode(state);
    const track = state?.item ?? state?.track;
    const song = songId(track);
    if (lastSong !== song) {
      ui.cinemaError.hidden = true;
      clearTimeout(restoreTimer);
    }
    lastSong = song;
    if (ui.cinemaOpen.hidden !== !mode) ui.cinemaOpen.hidden = !mode;
    if (!mode && !ui.cinemaError.hidden) ui.cinemaError.hidden = true;
    if (!session) return;
    if (!mode && deviceUnavailable()) return leave(false);
    if (!track && !session.started) return;
    // A partial update while the video mounts must not cancel the switch.
    // Keep the original loading deadline and still honor explicit restrictions.
    if (session.started && !projected && song === session.song && !state?.signals?.length &&
        !state?.restrictions?.disallowSignals?.[AUDIO] && !state?.restrictions?.disallowSignals?.[VIDEO]) return;
    if (song !== session.song || (session.started && mode !== "video")) {
      leave(false);
      return;
    }
    if (mode !== "video") return;
    session.started = true;
    const surface = projected?.surface.isConnected ? projected.surface : document.querySelector(".VideoPlayer__container");
    const video = surface?.querySelector("video");
    if (video?.error) return fail(session);
    const ready = video && video.readyState >= HTMLMediaElement.HAVE_METADATA;
    if (projected) {
      if (ready && surface === projected.surface && surface.matches(":popover-open")) return;
      projected.release();
      projected = undefined;
      ui.videoStatus.hidden = false;
      watchLoading();
    }
    if (!ready) return;
    try {
      projected = project(surface, ui.screen, dialog);
      clearTimeout(timeout);
      ui.videoStatus.hidden = true;
    } catch { fail(session); }
  }

  function enter() {
    const state = readState();
    const mode = availableMode(state);
    if (session || !mode || !dialog.open || ui.hero.hidden || !ui.settings.hidden) return;
    clearTimeout(restoreTimer);
    const attempt = { song: songId(state.item ?? state.track), switched: mode === "audio" };
    session = attempt;
    ui.cinemaError.hidden = true;
    ui.videoStatus.hidden = false;
    setView(true);
    watchLoading();
    if (!attempt.switched) return sync(state);
    try {
      Promise.resolve(getPlayer().sendSignal(VIDEO)).catch(() => fail(attempt));
    } catch { fail(attempt); }
  }

  ui.cinemaOpen.addEventListener("click", enter, { signal });
  ui.cinemaBack.addEventListener("click", () => leave(), { signal });
  document.addEventListener("visibilitychange", watchLoading, { signal });
  signal.addEventListener("abort", () => {
    clearTimeout(restoreTimer);
    leave();
  }, { once: true });
  function positionMs() {
    const video = projected?.surface.querySelector("video");
    if (video?.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && Number.isFinite(video.currentTime)) {
      return video.currentTime * 1000;
    }
  }
  return { sync, leave, positionMs, reposition: () => projected?.position() };
}
