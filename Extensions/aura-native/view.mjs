import { createAlbumTransition } from "./album-transition.mjs";
import { createMotion } from "./motion.mjs";

const ROOT = document.documentElement;
const WIDE_MIN_WIDTH = 1050;
const WIDE_MIN_HEIGHT = 540;
const PANELS = {
  root: ".Root__top-container",
  top: "#global-nav-bar, .Root__globalNav",
  left: "#Desktop_LeftSidebar_Id, .Root__nav-bar",
  main: "#main-view, .Root__main-view",
  right: ".Root__right-sidebar",
  dock: ".Root__now-playing-bar",
};
const GRID_PANELS = new Map([
  ["global-nav", "top"],
  ["left-sidebar", "left"],
  ["main-view", "main"],
  ["right-sidebar", "right"],
  ["now-playing-bar", "dock"],
]);
const PANEL_ATTRIBUTE = "data-aura-panel";
const LIBRARY = ".main-yourLibraryX-library";
const LIBRARY_LIST = ".main-yourLibraryX-libraryRootlist";
const OVERLAYS = [
  "#aura-immersive[open]", "dialog[open]", "[role='dialog'][aria-modal='true']",
  ".Root__cinema-view", "[data-cinema-npv-postEnter]",
].join(",");
const POPOVERS = "[role='menu'],[role='listbox'],[role='tooltip'],[data-tippy-root]";
const MOTION_POPOVERS = "[role='menu'],[role='listbox'],[role='dialog'][aria-modal='true']";
const TRACK_ROW = ".main-trackList-trackListRow,[data-testid='tracklist-row']";
const MEDIA_CARD = ".main-card-cardContainer,.main-yourLibraryX-listItem,[data-testid='card-container']";
const PLAY_CONTROL = [
  ".main-trackList-rowImagePlayButton", ".main-playButton-PlayButton button",
  "[data-testid='play-button']", "[data-testid='control-button-playpause']", "[data-testid^='control-button-skip-']",
].join(",");
const PRIMARY_FILTER = /^(playlists|álbuns|albums|çalma listeleri|albümler)$/i;
const LAYOUT_NODES = [...Object.values(PANELS), `[${PANEL_ATTRIBUTE}]`, LIBRARY, OVERLAYS, POPOVERS].join(",");

function visible(element) {
  if (!element?.isConnected || !element.getClientRects().length) return false;
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 && getComputedStyle(element).visibility === "visible";
}

function findPanels() {
  const app = document.getElementById("main");
  if (!app) return {};

  const panels = Object.fromEntries(Object.entries(PANELS).map(([key, selector]) =>
    [key, app.querySelector(selector)],
  ));
  // Spotify's named grid areas remain available when Spicetify leaves class names unmapped.
  if (!panels.root) {
    const anchor = panels.main ?? panels.top ?? panels.left;
    for (let parent = anchor?.parentElement; parent && app.contains(parent); parent = parent.parentElement) {
      const areas = getComputedStyle(parent).gridTemplateAreas;
      if (areas.includes("main-view") && areas.includes("now-playing-bar")) {
        panels.root = parent;
        break;
      }
    }
  }
  if (panels.root && Object.values(panels).some((panel) => !panel)) {
    const known = new Set(Object.values(panels));
    for (const child of panels.root.children) {
      if (known.has(child)) continue;
      const key = GRID_PANELS.get(getComputedStyle(child).gridRowStart);
      if (key) panels[key] ??= child;
    }
  }
  return panels;
}

function changesLayout(records, shell) {
  return records.some((record) => {
    if (record.type === "attributes" || record.target === shell) return true;
    if (record.target instanceof Element && record.target.closest(LIBRARY_LIST + ",#aura-immersive,.aura-motion-layer")) return false;
    return [...record.addedNodes, ...record.removedNodes].some((node) =>
      node instanceof Element && (node.matches(LAYOUT_NODES) || node.querySelector(LAYOUT_NODES)),
    );
  });
}

// The Windows caption buttons live outside the DOM, above even modal dialogs.
function watchWindowButtons(platform, signal) {
  const windows = /^win/i.test(platform.operatingSystem || navigator.platform);
  if (!windows) return () => {};
  let enabled = false;
  let nearTop = false;
  let visible = true;
  const options = { signal, capture: true };

  async function sync() {
    if (document.fullscreenElement || typeof platform.NativeAPI?.setWindowButtonsVisibility !== "function") return;
    const show = !enabled || nearTop || document.hidden;
    if (visible === show) return;
    visible = show;
    try {
      await platform.NativeAPI.setWindowButtonsVisibility(show);
    } catch {
      // Older clients may expose the API without supporting it.
      if (visible === show) visible = !show;
    }
  }

  window.addEventListener("pointermove", (event) => {
    const reveal = event.pointerType === "touch" || event.clientY <= (nearTop ? 88 : 72);
    if (reveal === nearTop) return;
    nearTop = reveal;
    sync();
  }, { ...options, passive: true });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Tab" || (event.key === "Alt" && !event.ctrlKey)) {
      nearTop = true;
      sync();
    }
  }, options);
  document.addEventListener("visibilitychange", sync, options);
  document.addEventListener("fullscreenchange", () => { visible = true; sync(); }, options);
  signal.addEventListener("abort", () => { enabled = false; sync(); }, { once: true });
  return (active) => { enabled = active; sync(); };
}

export function createNativeLayout({
  spicetify, signal, layoutLabel, preferences, setLayout, getBackdrop, getTrack, accentForArtwork,
  navClock, syncClock,
}) {
  const veil = document.createElement("div");
  veil.className = "aura-native-background";
  veil.setAttribute("aria-hidden", "true");
  const image = document.createElement("img");
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  veil.append(image);
  document.body.prepend(veil);

  let panels = {};
  let layoutTimer;
  let buttonState;
  let button;
  let menu;
  const options = { signal };
  const player = spicetify.Player;
  const immersive = document.getElementById("aura-immersive");
  const setAutoHide = watchWindowButtons(spicetify.Platform, signal);
  const motion = createMotion({
    host: document.body,
    signal,
    enabled: () => !preferences().reduceMotion && !immersive?.open,
  });
  const albumTransition = createAlbumTransition({ motion, panels: () => panels });
  let lastTrack = getTrack?.()?.uri;
  let playCue;
  let accentSource;

  function syncBackground() {
    if (document.hidden || !ROOT.hasAttribute("data-aura-native")) return;
    const source = getBackdrop();
    if (image.getAttribute("src") === (source || null)) return;
    image.hidden = true;
    if (source) image.src = source;
    else image.removeAttribute("src");
  }

  function syncPanelAccent(track) {
    if (document.hidden || !ROOT.hasAttribute("data-aura-native")) return;
    const config = preferences();
    const manual = config.colorMode === "manual" ? config.accent : "";
    const source = manual || track?.artwork || "";
    if (accentSource === source) return;
    accentSource = source;
    if (manual) ROOT.style.setProperty("--aura-native-accent", manual);
    else if (!source) ROOT.style.removeProperty("--aura-native-accent");
    else void accentForArtwork(source).then((color) => {
      if (!signal.aborted && accentSource === source) ROOT.style.setProperty("--aura-native-accent", color);
    });
  }

  function onTrackChange() {
    const track = getTrack?.();
    syncBackground();
    syncPanelAccent(track);
    if (!track?.uri || track.uri === lastTrack) return;
    lastTrack = track.uri;
    const cue = playCue;
    playCue = undefined;
    if (!motion.active()) return;
    const right = panels.right;
    const cover = panels.dock?.querySelector(".main-nowPlayingWidget-coverArtContainer, [data-testid='cover-art-button'] img");
    const info = panels.dock?.querySelector(".main-nowPlayingWidget-trackInfo, .main-trackInfo-container");
    let destination = cover ?? panels.dock;
    if (right?.getAttribute("data-right-sidebar-hidden") !== "true" && visible(right)) {
      const rect = right.getBoundingClientRect();
      destination = { x: rect.left + rect.width / 2, y: rect.top + rect.height * .32 };
    }
    const source = cue && performance.now() - cue.time <= 1800 ? cue.point : undefined;
    motion.fly(source, destination, track.artwork);
    motion.reveal(cover, { zoom: .9 });
    motion.reveal(info, { x: 7, delay: 35 });
  }

  function onMediaClick(event) {
    if (!motion.active() || event.button !== 0 || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        !(event.target instanceof Element)) return;
    const target = event.target;
    const control = target.closest("button,[role='button']");
    if (control?.matches(":disabled,[aria-disabled='true']") || target.closest(MOTION_POPOVERS)) return;
    const play = target.closest(PLAY_CONTROL);
    if (!play && albumTransition.capture(target)) return;
    const row = target.closest(TRACK_ROW);
    const item = row ?? target.closest(MEDIA_CARD);
    if (!play && (!item || (control && control !== item && item.contains(control)))) return;
    const point = event.detail ? { x: event.clientX, y: event.clientY } : play ?? item;
    if (event.detail < 2) motion.wave(point, play ? 96 : 146);
    if (play || row) playCue = { point, time: performance.now() };
  }

  document.addEventListener("click", onMediaClick, { ...options, capture: true });
  document.addEventListener("keydown", (event) => {
    if (event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) albumTransition.captureExit();
  }, { ...options, capture: true });
  image.addEventListener("load", () => { image.hidden = image.currentSrc !== image.src; }, options);
  image.addEventListener("error", () => { image.hidden = true; }, options);
  player.addEventListener("songchange", onTrackChange);

  let unlisten;
  let watchingHistory = false;
  const page = (pathname) => pathname?.startsWith("/search/") ? "/search" : pathname;
  function readPath() {
    try { return spicetify.Platform.History?.location?.pathname; }
    catch { return undefined; }
  }
  let currentPath;
  let pageFrame;
  let pageTimer;
  let pendingPage;

  function cancelPage() {
    cancelAnimationFrame(pageFrame);
    clearTimeout(pageTimer);
    motion.stop(pendingPage?.target);
    pendingPage = undefined;
    pageFrame = undefined;
  }

  function revealPage() {
    pageFrame = undefined;
    if (!pendingPage || !motion.active()) return;
    const main = panels.main;
    const view = main?.querySelector(".main-view-container__scroll-node-child");
    const content = view ? view.firstElementChild : main?.querySelector("main, [role='main']");
    if (!content) return;
    // Spotify sometimes replaces the old route after the history callback.
    // Only follow one replacement, never animate individual list updates.
    if (pendingPage.target) {
      motion.stop(pendingPage.target);
      pendingPage.replaced = true;
    }
    pendingPage.target = content;
    motion.reveal(content, { x: pendingPage.x, opacity: .72, duration: 320 });
  }

  function onNavigate(entry, action) {
    const path = entry?.location?.pathname ?? entry?.pathname ?? readPath();
    if (!path || path === currentPath) return;
    const previous = currentPath;
    currentPath = path;
    cancelPage();
    if (!albumTransition.navigate(previous, path) && motion.active() && page(path) !== page(previous)) {
      const returning = (entry?.action ?? action) === "POP";
      pendingPage = { x: returning ? -10 : 10 };
      pageTimer = setTimeout(() => { pendingPage = undefined; }, 550);
      pageFrame = requestAnimationFrame(revealPage);
    }
  }

  function watchHistory() {
    if (watchingHistory) return;
    try {
      const history = spicetify.Platform.History;
      if (typeof history?.listen !== "function") return;
      currentPath = readPath();
      unlisten = history.listen(onNavigate);
      watchingHistory = true;
    } catch { /* Retry on the next layout update without blocking the other panels. */ }
  }

  function toggle() { setLayout(!preferences().nativeLayout); }
  try {
    if (spicetify.Topbar?.Button) button = new spicetify.Topbar.Button(layoutLabel, "album", toggle);
  } catch { /* O menu do perfil oferece o mesmo controle. */ }
  try {
    if (spicetify.Menu?.Item) {
      const item = new spicetify.Menu.Item(layoutLabel, preferences().nativeLayout, toggle, "album");
      item.register();
      menu = item;
    }
  } catch { /* The navigation button and immersive settings still control the layout. */ }

  function update() {
    layoutTimer = undefined;
    if (document.hidden) return;
    watchHistory();
    const next = findPanels();
    const changed = Object.keys(PANELS).filter((key) => next[key] !== panels[key]);
    if (changed.length) {
      for (const key of changed) panels[key]?.removeAttribute(PANEL_ATTRIBUTE);
      for (const key of changed) next[key]?.setAttribute(PANEL_ATTRIBUTE, key);
      sizes.disconnect();
      for (const panel of Object.values(next).filter(Boolean)) sizes.observe(panel);
      panels = next;
      if (changed.includes("main") && pendingPage && pageFrame === undefined && !pendingPage.replaced) {
        pageFrame = requestAnimationFrame(revealPage);
      }
    }
    const config = preferences();
    const supported = panels.root && panels.main;
    const active = Boolean(config.nativeLayout && supported);
    const compact = active && (innerWidth < WIDE_MIN_WIDTH || innerHeight < WIDE_MIN_HEIGHT);
    ROOT.toggleAttribute("data-aura-native", active);
    ROOT.toggleAttribute("data-aura-native-compact", compact);
    ROOT.toggleAttribute("data-aura-native-local", active && Boolean(config.background));
    ROOT.toggleAttribute("data-aura-native-motion", Boolean(supported && !config.reduceMotion && !immersive?.open));
    setAutoHide(Boolean(active || immersive?.open));
    const clockHost = active && !compact && config.showClock ? panels.top : null;
    if (clockHost && navClock.parentElement !== clockHost) {
      clockHost.append(navClock);
      syncClock();
    } else if (!clockHost && navClock.parentElement) {
      navClock.remove();
      syncClock();
    }
    if (config.reduceMotion || immersive?.open) {
      cancelPage();
      albumTransition.cancel();
      motion.clear();
    }
    if (buttonState !== config.nativeLayout) {
      buttonState = config.nativeLayout;
      menu?.setState?.(buttonState);
      button?.element?.setAttribute("aria-pressed", String(buttonState));
    }
    if (active) {
      syncBackground();
      syncPanelAccent(getTrack?.());
    } else {
      image.hidden = true;
      image.removeAttribute("src");
    }

    // Spotify's Expand Library action opens a modal. Leave it to the user.
    if (active && panels.left) {
      for (const filter of panels.left.querySelectorAll("[role='option']")) {
        filter.toggleAttribute("data-aura-library-filter", PRIMARY_FILTER.test(filter.textContent.trim()));
      }
    }
  }

  function schedule() {
    if (!document.hidden && layoutTimer === undefined) layoutTimer = setTimeout(update, 34);
  }
  const sizes = new ResizeObserver(schedule);
  const shownMenus = new WeakSet();
  const layoutChanges = new MutationObserver((records) => {
    if (document.hidden) return;
    if (pendingPage && !pendingPage.replaced && pageFrame === undefined && !pendingPage.target?.isConnected &&
        records.some(record => record.addedNodes.length && panels.main?.contains(record.target))) {
      pageFrame = requestAnimationFrame(revealPage);
    }
    if (!changesLayout(records, panels.root)) return;
    schedule();
    if (!motion.active()) return;
    let remaining = 4;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element) || !node.isConnected) continue;
        const popup = node.matches(MOTION_POPOVERS) ? node : node.querySelector(MOTION_POPOVERS);
        if (!popup || shownMenus.has(popup) || !visible(popup)) continue;
        shownMenus.add(popup);
        motion.reveal(popup, { y: 6, zoom: .985, opacity: .7, duration: 230 });
        if (--remaining === 0) return;
      }
    }
  });
  layoutChanges.observe(document.body, { childList: true, subtree: true, attributes: true,
    attributeFilter: ["open", "aria-modal", "data-right-sidebar-hidden", "data-cinema-npv-postEnter"] });
  window.addEventListener("resize", schedule, options);
  document.addEventListener("visibilitychange", () => {
    clearTimeout(layoutTimer);
    layoutTimer = undefined;
    playCue = undefined;
    if (document.hidden) {
      cancelPage();
      albumTransition.cancel();
    }
    else update();
  }, options);
  signal.addEventListener("abort", () => {
    clearTimeout(layoutTimer);
    cancelPage();
    albumTransition.cancel();
    if (typeof unlisten === "function") unlisten();
    sizes.disconnect();
    layoutChanges.disconnect();
    player.removeEventListener("songchange", onTrackChange);
    button?.deregister?.();
    menu?.deregister?.();
    navClock.remove();
    veil.remove();
    for (const panel of Object.values(panels)) panel?.removeAttribute(PANEL_ATTRIBUTE);
    ROOT.style.removeProperty("--aura-native-accent");
    for (const key of ["data-aura-native", "data-aura-native-compact", "data-aura-native-local", "data-aura-native-motion"]) {
      ROOT.removeAttribute(key);
    }
  }, { once: true });

  update();
  return { refresh: schedule };
}
