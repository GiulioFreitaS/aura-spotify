const SCENES = "aura:scenes:v1";
const LIMIT = 6;

// Store snapshots separately so a slider change never serializes every wallpaper.
// Only visual keys enter the normal preference validator on restore.
export function createScenes({ ui, text, storage, read, keys, apply }) {
  const snapshot = source => Object.fromEntries(keys.filter(key => Object.hasOwn(source, key)).map(key => [key, source[key]]));
  let entries = [];
  let raw, damaged = false;
  try { raw = storage.get(SCENES); }
  catch {
    // Storage may be temporarily unavailable. Never overwrite unread data.
    ui.sceneStatus.textContent = text.saveError;
    ui.sceneSave.disabled = true;
    return { reset() {} };
  }
  try {
    const saved = JSON.parse(raw || "[]");
    if (!Array.isArray(saved)) throw Error();
    entries = saved.slice(0, LIMIT).filter(item => typeof item?.name === "string" && item.name.trim() &&
      item.look && typeof item.look === "object").map(item => ({ name: item.name.slice(0, 32), look: snapshot(item.look) }));
  } catch {
    damaged = true;
    ui.sceneStatus.textContent = text.sceneDamaged;
  }
  let pending;
  function reset() {
    if (pending) pending.textContent = pending === ui.sceneSave ? text.sceneSave : text.sceneRemove;
    pending = null;
    ui.sceneStatus.textContent = damaged ? text.sceneDamaged : text.scenesHint;
  }
  function persist(next, message) {
    try {
      storage.set(SCENES, JSON.stringify(next));
    } catch {
      ui.sceneStatus.textContent = text.saveError;
      return;
    }
    entries = next;
    damaged = false;
    reset();
    render();
    ui.sceneStatus.textContent = message;
    ui.sceneName.value = "";
    ui.sceneName.focus();
  }
  function save() {
    const confirmed = pending === ui.sceneSave;
    reset();
    const name = ui.sceneName.value.trim();
    if (!name) return ui.sceneName.focus();
    if (damaged && !confirmed) {
      pending = ui.sceneSave;
      pending.textContent = text.sceneReplace;
      pending.focus();
      return;
    }
    if (entries.some(item => item.name.toLowerCase() === name.toLowerCase())) {
      ui.sceneStatus.textContent = text.sceneDuplicate;
      return;
    }
    if (entries.length >= LIMIT) {
      ui.sceneStatus.textContent = text.sceneLimit;
      return;
    }
    persist([...entries, { name, look: snapshot(read()) }], text.sceneSaved);
  }
  function render() {
    ui.sceneList.replaceChildren();
    for (const item of entries) {
      const row = document.createElement("div");
      row.className = "aura-saved-scene";
      const name = document.createElement("strong");
      name.textContent = item.name;
      name.title = item.name;
      const swatch = document.createElement("span");
      swatch.setAttribute("aria-hidden", "true");
      const { accent, colorMode } = item.look;
      if (colorMode === "manual" && /^#[a-f0-9]{6}$/i.test(accent)) swatch.style.backgroundColor = accent;
      const use = document.createElement("button");
      const remove = document.createElement("button");
      use.type = remove.type = "button";
      use.textContent = text.sceneApply;
      remove.textContent = text.sceneRemove;
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", item.name);
      use.onclick = () => {
        reset();
        ui.sceneStatus.textContent = apply(item.look) ? text.sceneApplied + " · " + item.name : text.saveError;
      };
      remove.onclick = () => {
        if (pending === remove) return persist(entries.filter(entry => entry !== item), text.sceneDeleted);
        reset();
        pending = remove;
        remove.textContent = text.sceneConfirm;
      };
      remove.onblur = () => { if (pending === remove) reset(); };
      row.append(swatch, name, use, remove);
      ui.sceneList.append(row);
    }
  }
  ui.sceneSave.onclick = save;
  ui.sceneSave.onblur = () => { if (pending === ui.sceneSave) reset(); };
  ui.sceneName.onkeydown = event => {
    if (event.key === "Enter" && !event.isComposing && !event.repeat) {
      event.preventDefault();
      save();
    }
  };
  render();
  return { reset };
}

// A single event-driven player can move between Spotify and a supported
// document picture-in-picture window. Keep its styles local to both hosts.
export function createMiniPlayer({ player, read, text, signal, open }) {
  const host = document.createElement("div");
  host.id = "aura-mini";
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", text.mini);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { all:initial; display:block; position:fixed; z-index:20; bottom:116px; right:22px; width:min(344px,calc(100vw - 24px)); color:#fff6ea; font:14px/1.25 "Segoe UI",system-ui,sans-serif; -webkit-app-region:no-drag; }
      * { box-sizing:border-box }
      section { display:grid; grid-template-columns:78px minmax(0,1fr) auto; gap:4px 14px; align-items:center; border-radius:25px; padding:15px 13px 13px 16px; background:radial-gradient(ellipse at top left,#614739,transparent 72%),linear-gradient(145deg,#302932,#15121c); border:1px solid #fff3; box-shadow:0 12px 35px #07040b80,inset 0 1px #fff1; user-select:none }
      button { border:0; padding:0; color:inherit; background:none; width:29px; height:29px; border-radius:50%; display:grid; place-items:center; cursor:pointer }
      button:hover { background:#fff2 }
      button:focus-visible { outline:2px solid #fde3bc; outline-offset:2px }
      [hidden] { display:none }
      svg { width:16px; height:16px; fill:currentColor }
      .record { width:78px; height:78px; grid-row:1 / 3; background:repeating-radial-gradient(circle,#fff1 0 1px,transparent 1px 3px),conic-gradient(#100e14,#554c53,#100e14,#282532,#100e14); box-shadow:0 4px 10px #0009,inset 0 0 0 1px #fff3 }
      img { display:block; width:56px; height:56px; object-fit:cover; border-radius:50% }
      .info { touch-action:none; cursor:grab; min-width:0; padding:3px 0; }
      .info:active { cursor:grabbing }
      strong,small { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
      small { color:#e4d4c6; font-size:12px; margin-top:3px }
      nav { grid-column:2; display:flex; align-items:center; gap:10px }
      aside { grid-column:3; grid-row:1 / 3; align-self:stretch; display:flex; flex-direction:column; justify-content:space-between; color:#f4deca }
      .play { background:#ffeace; color:#281c21; width:34px; height:34px; box-shadow:0 3px 8px #0006 }
      .play:hover { background:#fff7eb }
      .play svg { width:18px; height:18px }
      p { grid-column:1/-1; font-size:12px; margin:3px 0 0; color:#f8dbb4 }
      p:empty { display:none }
      :host([data-pop]) { inset:0; width:100%; background:#1c171f }
      :host([data-pop]) section { height:100%; border-radius:0; border:0; box-shadow:none }
      :host([data-pop]) .info { cursor:default }
      @media(max-width:310px) {
        section { grid-template-columns:54px minmax(0,1fr) auto; gap:4px 8px; padding:10px }
        .record { width:54px; height:54px }
        img { width:40px; height:40px }
        nav { gap:2px }
      }
    </style>
    <section>
      <button class="record" aria-label="${text.immersiveMode}" title="${text.immersiveMode}"><img alt="" hidden referrerpolicy="no-referrer"></button>
      <div class="info" aria-live="polite"><strong></strong><small></small></div>
      <aside>
        <button class="close" aria-label="${text.closeMini}" title="${text.closeMini}"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        <button class="float" aria-label="${text.floatMini}" title="${text.floatMini}"><svg viewBox="0 0 24 24"><path d="M10 5H4v15h15v-6M12 12l8-8m-6 0h6v6" stroke="currentColor" stroke-width="1.8" fill="none"/></svg></button>
      </aside>
      <nav aria-label="${text.playbackControls}">
        <button data-method="back" aria-label="${text.previousTrack}"><svg viewBox="0 0 24 24"><path d="M5 4h2v16H5zm14 0L7 12l12 8z"/></svg></button>
        <button class="play" data-method="togglePlay"><svg viewBox="0 0 24 24"><path/></svg></button>
        <button data-method="next" aria-label="${text.nextTrack}"><svg viewBox="0 0 24 24"><path d="M17 4h2v16h-2zM5 4l12 8-12 8z"/></svg></button>
      </nav>
      <p role="status"></p>
    </section>`;
  const find = selector => root.querySelector(selector);
  const art = find("img");
  const play = find(".play");
  const pop = find(".float");
  const info = find(".info");
  const status = find("p");
  const canDetach = window.isSecureContext && typeof window.documentPictureInPicture?.requestWindow === "function";
  let active = false, popup, drag, generation = 0;
  art.onload = () => { art.hidden = !art.naturalWidth; };
  art.onerror = () => { art.hidden = true; };

  function sync() {
    if (!active) return;
    const track = read();
    find("strong").textContent = track.title;
    find("small").textContent = track.artist;
    if ((track.artwork || null) !== art.getAttribute("src")) {
      art.hidden = true;
      if (track.artwork) art.src = track.artwork;
      else art.removeAttribute("src");
    }
    play.setAttribute("aria-label", track.playing ? text.pause : text.play);
    find(".play path").setAttribute("d", track.playing ? "M5 4h5v16H5zm9 0h5v16h-5z" : "M6 3l14 9-14 9z");
  }

  function place(x, y) {
    if (!active || popup) return;
    const box = host.getBoundingClientRect();
    const left = Math.min(innerWidth - box.width - 8, Math.max(8, x ?? box.left));
    const top = Math.min(innerHeight - box.height - 8, Math.max(8, y ?? box.top));
    host.style.inset = Math.max(0,top) + "px auto auto " + Math.max(0,left) + "px";
  }
  const resize = () => place();
  info.onpointerdown = event => {
    if (popup || event.button !== 0) return;
    const box = host.getBoundingClientRect();
    drag = { x: event.clientX - box.left, y: event.clientY - box.top };
    info.setPointerCapture(event.pointerId);
  };
  info.onpointermove = event => {
    if (drag && info.hasPointerCapture(event.pointerId)) place(event.clientX - drag.x, event.clientY - drag.y);
  };
  info.onlostpointercapture = () => { drag = undefined; };

  function close() {
    if (!active) return;
    active = false;
    generation++;
    player.removeEventListener("songchange", sync);
    player.removeEventListener("onplaypause", sync);
    window.removeEventListener("resize", resize);
    document.documentElement.removeAttribute("data-aura-mini");
    host.remove();
    const win = popup;
    popup = undefined;
    if (win && !win.closed) win.close();
    document.adoptNode(host);
    host.removeAttribute("data-pop");
    art.removeAttribute("src");
  }
  function show() {
    if (active || signal.aborted) return;
    active = true;
    status.textContent = "";
    pop.hidden = !canDetach;
    pop.disabled = false;
    document.body.append(host);
    document.documentElement.setAttribute("data-aura-mini", "");
    player.addEventListener("songchange", sync);
    player.addEventListener("onplaypause", sync);
    window.addEventListener("resize", resize);
    sync();
    place();
    play.focus({ preventScroll: true });
  }
  pop.onclick = async () => {
    pop.disabled = true;
    const id = generation;
    try {
      const win = await window.documentPictureInPicture.requestWindow({ width: 344, height: 120 });
      if (generation !== id) return win.close();
      popup = win;
      win.addEventListener("pagehide", () => {
        if (popup !== win) return;
        popup = undefined;
        close();
      }, { once: true });
      win.document.title = "AURA · " + text.mini;
      host.style.removeProperty("inset");
      host.setAttribute("data-pop", "");
      pop.hidden = true;
      win.document.body.append(host);
      play.focus();
    } catch {
      if (generation === id) {
        pop.disabled = false;
        status.textContent = text.miniUnavailable;
        place();
      }
    }
  };
  for (const button of root.querySelectorAll("[data-method]")) {
    button.onclick = async () => {
      const id = generation;
      status.textContent = "";
      try {
        await player[button.dataset.method]();
        if (generation === id) sync();
      } catch {
        if (generation !== id) return;
        status.textContent = text.playerError;
        place();
      }
    };
  }
  find(".close").onclick = close;
  find(".record").onclick = () => { close(); open(); };
  host.onkeydown = event => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  };
  signal.addEventListener("abort", close, { once: true });
  return { show, close };
}
