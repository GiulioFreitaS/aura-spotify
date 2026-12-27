import { createLyricsService, hasTiming, trackKey } from "./index.mjs";
import { createBouncingBall } from "./bounce.mjs";

function lastStarted(lines, time) {
  let low = 0;
  let high = lines.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (lines[mid].startMs <= time) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

function activeAt(lines, latest, time) {
  const active = new Set();
  const latestStart = lines[latest]?.startMs;
  for (let index = latest; index >= 0; index--) {
    const line = lines[index];
    if (line.text && (line.endMs === undefined ? line.startMs === latestStart : time < line.endMs)) {
      active.add(index);
    }
  }
  return active;
}

function lyricRow(line) {
  const row = document.createElement("p");
  row.className = "aura-lyric-line";
  row.dir = "auto";
  if (!line.text.trim()) row.classList.add("aura-lyric-gap");
  const words = line.words?.map((word) => {
    const span = document.createElement("span");
    span.className = "aura-lyric-word";
    span.textContent = word.text;
    row.append(span);
    return span;
  }) ?? [];
  if (!words.length) row.textContent = line.text;
  return { row, words };
}

export function createLyricsView(panel, signal, motionDisabled, text, fetchSpotify, onTimed, ballEnabled) {
  const service = createLyricsService({ fetchSpotify });
  const statusMessages = {
    missing: text.lyricsMissing,
    mismatch: text.lyricsMismatch,
    unsupported: text.lyricsUnsupported,
    unavailable: text.lyricsSourceUnavailable,
  };
  const kindLabels = {
    word: text.lyricsByWord,
    line: text.lyricsByLine,
    plain: text.lyricsUnsynced,
  };
  const ui = Object.fromEntries([...panel.querySelectorAll("[data-lyrics]")].map(
    (node) => [node.dataset.lyrics, node],
  ));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const ball = createBouncingBall();
  let track;
  let duration;
  let key;
  let requestTrack;
  let request;
  let retryTimer;
  let result;
  let rows = [];
  let active = new Set();
  let lastCentered = -1;
  let manualScrollUntil = 0;
  let followTimer;
  const flow = document.createElement("div");
  flow.className = "aura-lyrics-flow";
  ui.scroll.append(flow);
  let slide;
  function stopSlide() {
    slide?.cancel();
    slide = undefined;
  }
  let time = 0;
  let nextChange = 0;

  function render(next, status) {
    ball.clear();
    stopSlide();
    result = next;
    rows = [];
    active = new Set();
    lastCentered = -1;
    manualScrollUntil = 0;
    clearTimeout(followTimer);
    ui.scroll.removeAttribute("data-manual");
    nextChange = 0;
    clearTimeout(retryTimer);

    ui.meta.hidden = !next || next.kind === "none";
    if (next?.source) {
      ui.source.href = next.source.url;
      ui.source.textContent = next.source.name;
    }
    ui.kind.textContent = kindLabels[next?.kind] ?? "";
    ui.kind.hidden = !ui.kind.textContent;
    ui.status.textContent = status ?? (next?.kind === "instrumental" ? text.lyricsInstrumental : statusMessages[next?.reason] ?? "");
    ui.status.hidden = !ui.status.textContent;
    ui.retry.hidden = next?.reason !== "unavailable" || !next.retryAt;
    if (!ui.retry.hidden) {
      const enableWhenReady = () => {
        const remaining = next.retryAt - Date.now();
        ui.retry.disabled = remaining > 0;
        if (remaining > 0) retryTimer = setTimeout(enableWhenReady, Math.min(remaining, 2_147_483_647));
      };
      enableWhenReady();
    }

    ui.scroll.hidden = !next?.lines.length;
    ui.scroll.dataset.timed = String(hasTiming(next));
    ui.timing.hidden = !hasTiming(next);
    rows = (next?.lines ?? []).map(lyricRow);
    flow.replaceChildren(...rows.map(({ row }) => row));
    ui.scroll.scrollTop = 0;
    paintTime(true);
  }

  function paintWords(line, fragments, playbackTime) {
    for (const [index, word] of line.words.entries()) {
      const started = word.startMs <= playbackTime;
      if (!started) nextChange = Math.min(nextChange, word.startMs);
      fragments[index].toggleAttribute("data-sung", started);
      fragments[index].toggleAttribute("data-current", started &&
        playbackTime < (line.words[index + 1]?.startMs ?? Infinity));
    }
  }

  function paintTime(jumped = false) {
    if (!hasTiming(result)) return;
    const lines = result.lines;
    const latest = lastStarted(lines, time);
    nextChange = lines[latest + 1]?.startMs ?? Infinity;
    const nextActive = activeAt(lines, latest, time);
    const firstActive = Math.min(...nextActive);
    for (const index of active) {
      if (!nextActive.has(index)) {
        rows[index].row.removeAttribute("aria-current");
        for (const word of rows[index].words) {
          word.removeAttribute("data-sung");
          word.removeAttribute("data-current");
        }
      }
    }
    for (const index of nextActive) {
      const { row, words } = rows[index];
      nextChange = Math.min(nextChange, lines[index].endMs ?? Infinity);
      if (!active.has(index)) row.setAttribute("aria-current", "true");
      if (words.length) paintWords(lines[index], words, time);
    }
    active = nextActive;

    const still = reducedMotion.matches || motionDisabled();
    const showBall = !still && ballEnabled?.() && !panel.hidden && !document.hidden;
    flow.toggleAttribute("data-ball", Boolean(showBall));
    if (showBall && !manualScrollUntil && Number.isFinite(firstActive)) {
      const line = lines[firstActive];
      const end = line.endMs ?? lines[firstActive + 1]?.startMs ?? (duration || Infinity);
      nextChange = Math.min(nextChange, ball.move(rows[firstActive], line, end, time, jumped));
    } else ball.clear();

    if (manualScrollUntil || firstActive === lastCentered) return;
    const spotlight = panel.closest("[data-lyrics-spotlight]");
    const height = ui.scroll.clientHeight;
    if (!height) return;
    if (!Number.isFinite(firstActive)) {
      // Leave room for the first line to enter, without a half-empty screen.
      if (spotlight && latest < 0) {
        stopSlide();
        lastCentered = -1;
        ui.scroll.scrollTop = height * .29;
      }
      return;
    }

    const row = rows[firstActive].row;
    const top = flow.offsetTop + row.offsetTop - (height - row.offsetHeight) / 2;
    // Sparse progress ticks can be seconds apart during normal playback.
    // A jump in timestamps alone isn't a seek when the next verse is adjacent.
    const nearby = lastCentered >= 0 && Math.abs(firstActive - lastCentered) <= 2;
    const entering = lastCentered === -1 && !jumped;
    lastCentered = firstActive;
    if (!spotlight) {
      stopSlide();
      ui.scroll.scrollTo({ top, behavior: jumped || still ? "instant" : "smooth" });
      return;
    }

    // Move one continuous sheet. Retarget from its visible position if the
    // next cue arrives before the preceding motion has settled.
    const transform = slide && getComputedStyle(flow).transform;
    const offset = transform && transform !== "none" ? new DOMMatrixReadOnly(transform).m42 : 0;
    const from = ui.scroll.scrollTop - offset;
    stopSlide();
    ui.scroll.scrollTop = top;
    const dy = ui.scroll.scrollTop - from;
    if (still || !(nearby || entering) || Math.abs(dy) < 1 || Math.abs(dy) > height) return;
    try {
      slide = flow.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }],
        { duration: 590, easing: "cubic-bezier(.22,.68,.2,1)" });
      slide.onfinish = event => { if (slide === event.target) slide = undefined; };
    } catch { stopSlide(); }
  }

  function lookup() {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    render(null, text.lyricsSearching);
    service.lookup(requestTrack, controller.signal).then((next) => {
      if (request !== controller || !next) return;
      render(next);
      if (hasTiming(next)) onTimed?.();
    }, () => {
      if (request === controller) render(null, statusMessages.unavailable);
    });
  }

  ui.retry.addEventListener("click", () => {
    if (result?.retryAt && Date.now() >= result.retryAt) lookup();
  }, { signal });
  function pauseAutoScroll() {
    ball.clear();
    stopSlide();
    manualScrollUntil = performance.now() + 5000;
    lastCentered = -1;
    ui.scroll.setAttribute("data-manual", "");
    clearTimeout(followTimer);
    followTimer = setTimeout(() => {
      manualScrollUntil = 0;
      ui.scroll.removeAttribute("data-manual");
      paintTime();
      onTimed?.();
    }, 5000);
  }
  const resize = new ResizeObserver(() => {
    if (ui.scroll.clientHeight && hasTiming(result) && !manualScrollUntil) {
      lastCentered = -1;
      paintTime(true);
    }
  });
  resize.observe(ui.scroll);
  reducedMotion.addEventListener("change", () => {
    stopSlide();
    ball.clear();
    paintTime(true);
  }, { signal });
  signal.addEventListener("abort", () => {
    ball.clear();
    stopSlide();
    clearTimeout(followTimer);
    resize.disconnect();
  }, { once: true });
  // A click only focuses the lyrics. Pause following for scroll gestures,
  // scrollbar interaction and keys that actually navigate the sheet.
  const passive = { signal, passive: true };
  ui.scroll.addEventListener("wheel", pauseAutoScroll, passive);
  ui.scroll.addEventListener("touchmove", pauseAutoScroll, passive);
  ui.scroll.addEventListener("pointerdown", event => {
    if (event.target !== ui.scroll || event.button !== 0 || event.pointerType !== "mouse") return;
    const { clientLeft, clientWidth, offsetWidth } = ui.scroll;
    const x = event.clientX - ui.scroll.getBoundingClientRect().left;
    if (x >= clientLeft + clientWidth && x < offsetWidth) pauseAutoScroll();
  }, passive);
  ui.scroll.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) pauseAutoScroll();
  }, passive);

  return {
    resetLayout() {
      stopSlide();
      ball.clear();
      lastCentered = -1;
      paintTime(true);
    },
    firstVerseMs() {
      if (!hasTiming(result)) return;
      return result.lines.find((line) => /[\p{L}\p{N}]/u.test(line.text))?.startMs;
    },
    setTrack(nextTrack, nextDuration) {
      if (track === nextTrack && duration === nextDuration) return;
      track = nextTrack;
      duration = nextDuration;
      const next = nextTrack && { ...nextTrack, durationMs: nextDuration };
      const nextKey = trackKey(next) ?? (next ? "unsupported" : "empty");
      if (nextKey === key) return;
      key = nextKey;
      requestTrack = next;
      request?.abort();
      request = undefined;
      if (!next) render(null, text.lyricsEmpty);
      else if (nextKey === "unsupported") render(null, statusMessages.unsupported);
      else lookup();
    },
    updateTime(positionMs, offsetMs) {
      const next = positionMs - offsetMs;
      if (!hasTiming(result)) {
        // A paused clip may finish loading without another progress event.
        time = next;
        return Infinity;
      }
      const jumped = Math.abs(next - time) >= 750;
      const recenter = lastCentered === -1 && active.size && performance.now() >= manualScrollUntil;
      const changed = next < time || next >= nextChange || recenter;
      time = next;
      if (changed) paintTime(jumped);
      return nextChange - time;
    },
    clear() {
      request?.abort();
      request = undefined;
      track = undefined;
      duration = undefined;
      requestTrack = undefined;
      key = undefined;
      render(null);
    },
  };
}
