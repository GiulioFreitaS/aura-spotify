const TRACK = /^spotify:(track|local):/;
const FADE_MS = 30_000;

function playing(player, state) {
  const paused = state?.isPaused ?? state?.is_paused;
  return typeof paused === "boolean" ? !paused : player.isPlaying?.() === true;
}

// Time comes from playback state transitions, not the position within a track.
// The session never leaves this document. No progress polling or stored history.
export function createJourney({ player, describe, signal, enabled = true, now = () => performance.now() }) {
  const tracks = new Map();
  const artists = new Set();
  let active, since, total = 0;

  function settle(time) {
    if (active && time > since) {
      const elapsed = time - since;
      total += elapsed;
      active.ms += elapsed;
      if (!tracks.has(active.uri)) {
        tracks.set(active.uri, active);
        if (active.artist) artists.add(active.artist);
      }
    }
    since = time;
  }

  function sync(event) {
    if (!enabled) return;
    let track;
    try {
      const state = player.data;
      const item = state?.item ?? state?.track;
      if (item && !(state.isBuffering ?? state.is_buffering) && playing(player, state)) track = item;
    } catch { /* Stop counting while the player reconnects. */ }
    // Buffering can start and end between two play/pause events.
    if (event?.type === "onprogress" && active?.uri === track?.uri) return;
    settle(now());
    if (!TRACK.test(track?.uri)) active = undefined;
    else if (active?.uri !== track.uri) {
      try { active = tracks.get(track.uri) ?? { ...describe(track), uri: track.uri, ms: 0 }; }
      catch { active = undefined; }
    }
  }

  function reset() {
    active = undefined;
    tracks.clear();
    artists.clear();
    total = 0;
    sync();
  }

  const events = ["songchange", "onplaypause", "onprogress"];
  function listen(value) {
    for (const event of events) {
      if (value) player.addEventListener(event, sync);
      else player.removeEventListener(event, sync);
    }
  }
  if (enabled) listen(true);
  signal.addEventListener("abort", () => { listen(false); enabled = false; reset(); }, { once: true });
  sync();
  return {
    reset,
    get enabled() { return enabled; },
    toggle(value) {
      if (enabled === value) return;
      settle(now());
      active = undefined;
      enabled = value;
      listen(value);
      sync();
    },
    snapshot() {
      sync();
      const top = [...tracks.values()].sort((a, b) => b.ms - a.ms).slice(0, 3);
      return { total, tracks: tracks.size, artists: artists.size, top };
    },
  };
}

// One wake-up before the fade, then small steps based on the absolute deadline.
// No change to the operating system volume. Only restore levels we still own.
export function createSleep({ player, readState = () => player.data, device, signal, notify, now = () => Date.now() }) {
  let run;
  function localId() {
    const current = device?.();
    if (current?.isLocal !== true) throw Error("unknown or remote device");
    return current?.id ?? current?.deviceId ?? current?.device_id;
  }

  function sameDevice(task) {
    try { return task.id === localId(); }
    catch { return false; }
  }

  function volume() {
    try {
      const value = player.getVolume?.();
      if (Number.isFinite(value) && value >= 0 && value <= 1) return value;
    } catch { /* Fall back to pause only. */ }
  }

  function ownsLevel(task, value) {
    // Fade steps are 1%. Never mistake a manual step to mute for rounding.
    return task.last !== undefined && Math.abs(value - task.last) < .005;
  }

  async function waitForVolume(write) {
    let timeout;
    try {
      await Promise.race([write, new Promise((_, reject) => {
        timeout = setTimeout(() => reject(Error("volume timeout")), 2000);
      })]);
    } finally { clearTimeout(timeout); }
  }

  function paused() {
    try {
      const state = readState();
      const flag = state?.isPaused ?? state?.is_paused;
      const live = player.isPlaying?.();
      if (flag === false || live === true) return false;
      if (flag === true || live === false) return true;
    } catch { /* Unknown state is never confirmation of a pause. */ }
  }

  async function pauseAndConfirm(task) {
    // Command acceptance can precede the audio stopping. Require a stable
    // pause after dispatch, including time for the audio buffer to drain.
    const initial = paused();
    let pending = false, failed = false;
    if (initial !== true) {
      if (typeof player.pause !== "function" && initial !== false) return "sleepUnconfirmed";
      pending = true;
      try {
        const command = typeof player.pause === "function" ? player.pause() : player.togglePlay();
        Promise.resolve(command).then(() => { pending = false; }, () => { failed = true; });
      } catch { return "sleepUnconfirmed"; }
    }
    let stableSince;
    const limit = now() + 5000;
    while (!signal.aborted && !failed && now() < limit) {
      if (!sameDevice(task)) return "sleepDevice";
      if (!pending && paused() === true) {
        stableSince ??= now();
        if (!task.writing && now() - stableSince >= 300) return "sleepDone";
      } else {
        stableSince = undefined;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return "sleepUnconfirmed";
  }

  async function finish(task, reason) {
    if (task !== run || task.ending) return;
    task.ending = true;
    clearTimeout(task.timer);
    try {
      if (reason === "sleepDone") reason = await pauseAndConfirm(task);
      if (reason === "sleepCancelled" && task.writing) await waitForVolume(task.writing);
      if (reason === "sleepDone" && (signal.aborted || paused() !== true)) reason = "sleepUnconfirmed";
      if ((reason === "sleepDone" || reason === "sleepCancelled") &&
          task.last !== undefined && sameDevice(task) && ownsLevel(task, volume())) {
        await waitForVolume(player.setVolume(task.initial));
      }
    } catch { reason = "playerError"; }
    run = undefined;
    if (!signal.aborted) notify(reason);
  }

  async function tick(task) {
    if (task !== run || task.ending) return;
    if (!sameDevice(task)) return finish(task, "sleepDevice");
    const left = task.deadline - now();
    try {
      if (left <= 0) return finish(task, "sleepDone");
      // Schedule independently of the volume API. A slow write must never
      // delay the pause or allow two volume steps to race each other.
      const fade = !task.manual && typeof player.setVolume === "function";
      const wait = !fade ? left : left > FADE_MS ? left - FADE_MS : Math.min(500, left);
      task.timer = setTimeout(() => tick(task), wait);
      if (left <= FADE_MS && fade && !task.writing) {
        const level = volume();
        if (level === undefined || (task.last !== undefined && !ownsLevel(task, level))) {
          task.manual = true;
        } else if (playing(player, player.data)) {
          task.initial ??= level;
          const target = Math.max(.01, Math.round(task.initial * left / FADE_MS * 100) / 100);
          if (target < level - .004) {
            task.last = target;
            try {
              task.writing = Promise.resolve(player.setVolume(target));
              await task.writing;
            } catch {
              task.manual = true;
            } finally { task.writing = undefined; }
          }
        }
      }
    } catch { return finish(task, "playerError"); }
  }

  function cancel() { if (run) return finish(run, "sleepCancelled"); }
  signal.addEventListener("abort", cancel, { once: true });
  return {
    get deadline() { return run?.deadline; },
    start(minutes) {
      if (run || signal.aborted || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return;
      let id;
      try { id = localId(); }
      catch { notify("sleepDevice"); return; }
      run = { deadline: now() + minutes * 60_000, id };
      notify("sleepActive");
      tick(run);
    },
    cancel,
    manualVolume() {
      if (run && run.deadline - now() <= FADE_MS) {
        run.manual = true;
        run.last = undefined;
      }
    },
    checkDevice() {
      if (run && !sameDevice(run)) finish(run, "sleepDevice");
    },
  };
}

const TRACKING_KEY = "aura:journey-disabled";
const pad = value => String(value).padStart(2, "0");
function clock(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(seconds / 3600);
  return (hours ? hours + ":" : "") + pad(Math.floor(seconds / 60) % 60) + ":" + pad(seconds % 60);
}

export function createSession({ dialog, ui, text, player, storage, signal, device, readState, describe, entrance, alert }) {
  let enabled = true;
  try { enabled = storage.get(TRACKING_KEY) !== "1"; } catch { /* Session-only mode. */ }
  const journey = createJourney({ player, describe, signal, enabled });
  const sleep = createSleep({ player, device, readState, signal, notify });
  const options = { signal };
  let panel, fields, ticker, badgeTimer, confirm, status = "";
  const visible = () => Boolean(panel && !panel.hidden);
  let focused = document.hasFocus();
  const write = (element, value) => {
    const next = String(value);
    if (element.textContent !== next) element.textContent = next;
  };

  function notify(reason) {
    status = text[reason];
    if (!visible() && ["playerError", "sleepDevice", "sleepUnconfirmed"].includes(reason)) alert(status);
    refresh();
  }

  function badge() {
    clearTimeout(badgeTimer);
    const left = (sleep.deadline ?? 0) - Date.now();
    ui.sessionButton.toggleAttribute("data-timer", left > 0);
    const countdown = left > 0 ? Math.ceil(left / 60000) + " min" : text.session;
    write(ui.sessionLabel, countdown);
    ui.sessionButton.title = "Music Journey · Sleep Mode" + (left > 0 ? " · " + countdown : "");
    if (left > 0 && dialog.open && focused && !document.hidden) {
      badgeTimer = setTimeout(badge, left % 60000 || 60000);
    }
  }

  function render() {
    if (!visible() || document.hidden) return;
    const { total, tracks, artists, top } = journey.snapshot();
    write(fields.total, clock(total));
    write(fields.tracks, tracks);
    write(fields.artists, artists);
    fields.clear.disabled = !tracks;
    fields.empty.hidden = !!tracks;
    fields.rows.forEach((row, index) => {
      const entry = top[index];
      row.hidden = !entry;
      if (!entry) return;
      const image = row.querySelector("img");
      if ((entry.artwork || null) !== image.getAttribute("src")) {
        image.hidden = true;
        if (entry.artwork) image.src = entry.artwork;
        else image.removeAttribute("src");
      }
      write(row.querySelector("strong"), entry.title);
      write(row.querySelector("small"), entry.artist);
      write(row.querySelector("time"), clock(entry.ms));
    });
    const active = sleep.deadline !== undefined;
    const left = active ? Math.ceil((sleep.deadline - Date.now()) / 1000) * 1000 : Number(fields.minutes.value) * 60000;
    fields.presets.hidden = fields.custom.hidden = active;
    fields.start.hidden = active;
    fields.cancel.hidden = !active;
    fields.moon.toggleAttribute("data-active", active);
    write(fields.countdown, Number.isFinite(left) && left > 0 ? clock(left) : "00:00");
    write(fields.note, status);
  }

  function refresh() {
    clearInterval(ticker);
    badge();
    if (!visible() || document.hidden) return;
    render();
    if (focused && (journey.enabled || sleep.deadline !== undefined)) ticker = setInterval(render, 1000);
  }

  function clearConfirm() {
    confirm = false;
    fields.clear.textContent = text.clearJourney;
  }

  function build() {
    panel = document.createElement("section");
    panel.id = "aura-session";
    panel.className = "aura-settings aura-session";
    panel.hidden = true;
    panel.innerHTML = `
      <div class="aura-session-card">
        <header><h2 id="aura-session-title">${text.sessionTitle}</h2><button type="button" data-session="back">${text.back}</button></header>
        <div class="aura-session-grid">
          <section class="aura-journey">
            <h3>Music Journey</h3>
            <dl>
              <div><dt>${text.heard}</dt><dd data-session="total"></dd></div>
              <div><dt>${text.heardTracks}</dt><dd data-session="tracks"></dd></div>
              <div><dt>${text.heardArtists}</dt><dd data-session="artists"></dd></div>
            </dl>
            <h4>${text.ranking}</h4>
            <p data-session="empty">${text.emptyJourney}</p>
            <ol>${[1, 2, 3].map(i => `
              <li hidden><b>0${i}</b><span><img alt="" hidden decoding="async" referrerpolicy="no-referrer"></span>
              <div><strong></strong><small></small></div><time></time></li>`).join("")}</ol>
            <footer><label><input data-session="tracking" type="checkbox">${text.journeyTracking}</label>
              <button type="button" data-session="clear">${text.clearJourney}</button></footer>
            <p>${text.journeyHint}</p>
          </section>
          <form class="aura-sleep" data-session="form">
            <h3>Sleep Mode</h3>
            <div class="aura-sleep-dial" data-session="moon">
              <svg viewBox="0 0 36 36" aria-hidden="true"><path d="M30 23A15 15 0 0 1 13 5a14 14 0 1 0 17 18Z"/><path d="M25 3l1.4 5.6L32 10l-5.6 1.4L25 17l-1.4-5.6L18 10l5.6-1.4Z"/></svg>
              <time data-session="countdown"></time>
            </div>
            <div data-session="presets">${[15, 30, 45, 60].map(n => `<button type="button" data-minutes="${n}" aria-pressed="${n === 30}">${n} min</button>`).join("")}</div>
            <label data-session="custom">${text.sleepMinutes}<input data-session="minutes" type="number" min="1" max="180" step="1" required value="30"></label>
            <p>${text.sleepHint}</p>
            <button type="submit" data-session="start">${text.sleepStart}</button>
            <button type="button" data-session="cancel" hidden>${text.sleepStop}</button>
            <p data-session="note" role="status"></p>
          </form>
        </div>
      </div>`;
    dialog.append(panel);
    fields = Object.fromEntries([...panel.querySelectorAll("[data-session]")].map(node => [node.dataset.session, node]));
    fields.rows = [...panel.querySelectorAll("li")];
    for (const image of panel.querySelectorAll("img")) {
      image.onload = () => { image.hidden = !image.naturalWidth; };
      image.onerror = () => { image.hidden = true; };
    }
    fields.back.onclick = () => close();
    fields.tracking.checked = journey.enabled;
    fields.tracking.onchange = () => {
      journey.toggle(fields.tracking.checked);
      try { storage.set(TRACKING_KEY, journey.enabled ? "0" : "1"); }
      catch { alert(text.saveError); }
      refresh();
    };
    fields.clear.onblur = clearConfirm;
    fields.clear.onclick = () => {
      if (!confirm) {
        confirm = true;
        fields.clear.textContent = text.confirmClear;
        return;
      }
      clearConfirm();
      journey.reset();
      for (const row of fields.rows) {
        row.querySelector("img").removeAttribute("src");
        for (const node of row.querySelectorAll("strong,small,time")) node.textContent = "";
      }
      refresh();
    };
    fields.minutes.oninput = () => {
      status = "";
      for (const button of fields.presets.children) {
        button.setAttribute("aria-pressed", String(button.dataset.minutes === fields.minutes.value));
      }
      render();
    };
    for (const button of fields.presets.children) {
      button.onclick = () => {
        fields.minutes.value = button.dataset.minutes;
        fields.minutes.oninput();
      };
    }
    fields.form.onsubmit = event => {
      event.preventDefault();
      sleep.start(fields.minutes.valueAsNumber);
      if (sleep.deadline) fields.cancel.focus();
    };
    fields.cancel.onclick = async () => {
      await sleep.cancel();
      if (visible()) fields.start.focus();
    };
    panel.onclick = event => { if (event.target === panel) close(); };
  }

  function open() {
    if (!panel) build();
    panel.hidden = false;
    ui.shell.inert = true;
    dialog.setAttribute("aria-labelledby", "aura-session-title");
    ui.sessionButton.setAttribute("aria-expanded", "true");
    refresh();
    panel.scrollTop = 0;
    fields.back.focus({ preventScroll: true });
    entrance(panel.firstElementChild);
  }
  function close(focus = true) {
    clearInterval(ticker);
    if (!visible()) return;
    clearConfirm();
    panel.hidden = true;
    ui.shell.inert = false;
    dialog.removeAttribute("aria-labelledby");
    ui.sessionButton.setAttribute("aria-expanded", "false");
    if (focus && dialog.open) ui.sessionButton.focus({ preventScroll: true });
  }
  ui.sessionButton.hidden = false;
  ui.sessionButton.addEventListener("click", open, options);
  player.addEventListener("songchange", sleep.checkDevice);
  // Only suspend the display. Playback events and the sleep deadline must
  // still work while the listener uses a different app.
  window.addEventListener("blur", () => {
    focused = false;
    clearInterval(ticker);
    clearTimeout(badgeTimer);
  }, options);
  window.addEventListener("focus", () => {
    focused = true;
    if (dialog.open) refresh();
  }, options);
  document.addEventListener("visibilitychange", refresh, options);
  dialog.addEventListener("close", () => { if (!dialog.open) clearTimeout(badgeTimer); }, options);
  signal.addEventListener("abort", () => {
    clearInterval(ticker);
    clearTimeout(badgeTimer);
    player.removeEventListener("songchange", sleep.checkDevice);
  }, { once: true });
  return { close, refresh, manualVolume: sleep.manualVolume, get visible() { return visible(); } };
}
