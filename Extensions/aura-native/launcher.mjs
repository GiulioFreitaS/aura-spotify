// The trigger lives outside Spotify's replaceable playback bar. Only the
// travelling disc enters the modal top layer, for the duration of the launch.
export function createLauncher({ immersive, immersiveLabel, openImmersive, signal }) {
  const button = document.createElement("button");
  button.type = "button";
  button.hidden = true;
  button.className = "aura-launch";
  button.setAttribute("aria-label", immersiveLabel);
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", immersive.id);
  button.innerHTML = `
    <span class="aura-launch-disc" aria-hidden="true">
      <span class="aura-launch-art"><img alt="" hidden decoding="async" referrerpolicy="no-referrer"></span>
    </span>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 5h5v5m0-5-6 6M10 19H5v-5m0 5 6-6"/>
    </svg>`;
  const disc = button.firstElementChild;
  const art = disc.firstElementChild;
  const image = art.firstElementChild;
  image.onload = () => { image.hidden = !image.naturalWidth; };
  image.onerror = () => { image.hidden = true; };
  document.body.append(button);
  signal.addEventListener("abort", () => button.remove(), { once: true });

  function syncPlayback(playing) {
    button.toggleAttribute("data-playing", Boolean(playing));
  }

  function syncTrack(track) {
    const src = track?.artwork || null;
    if (image.getAttribute("src") !== src) {
      image.hidden = true;
      if (src) image.src = src;
      else image.removeAttribute("src");
    }
    syncPlayback(track?.playing);
  }

  function position(dock) {
    const rect = dock?.getBoundingClientRect();
    const size = Math.round(Math.min(76, Math.max(54, innerWidth * .043)));
    const gap = innerWidth < 1050 ? 16 : 24;
    const alongside = rect?.height && rect.right + size + gap + 12 <= innerWidth;
    const bottom = alongside ? innerHeight - (rect.top + rect.height / 2) - size / 2 :
      rect?.height ? innerHeight - rect.top + 16 : 110;
    button.style.width = size + "px";
    button.style.right = gap + "px";
    button.style.bottom = Math.max(14, Math.min(innerHeight - size - 14, bottom)) + "px";
  }

  function update(dock, config, track, obstructed) {
    button.hidden = obstructed;
    button.toggleAttribute("data-reduced", config.reduceMotion);
    const shortcut = (config.modifiers === "ctrl-shift" ? "Ctrl+Shift+" : "Ctrl+Alt+") + config.key;
    button.setAttribute("aria-keyshortcuts", shortcut.replace("Ctrl", "Control"));
    button.dataset.hint = immersiveLabel + "  ·  " + shortcut;
    syncTrack(track);
    position(dock);
  }

  button.addEventListener("click", () => {
    const rect = disc.getBoundingClientRect();
    const transform = getComputedStyle(art).transform;
    const matrix = new DOMMatrixReadOnly(transform === "none" ? undefined : transform);
    openImmersive({ rect, angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI });
  }, { signal });

  function launch({ rect, angle }, motion, ui) {
    if (!motion?.active() || !rect.width) return false;
    const target = ui.record.getBoundingClientRect();
    if (!target.width || target.top >= innerHeight || target.bottom <= 0) return false;
    const flight = disc.cloneNode(true);
    flight.classList.add("aura-launch-flight");
    Object.assign(flight.style, {
      top: target.top + "px", left: target.left + "px", width: target.width + "px",
    });
    immersive.append(flight);
    const dx = rect.left + rect.width / 2 - target.left - target.width / 2;
    const dy = rect.top + rect.height / 2 - target.top - target.height / 2;
    const start = rect.width / target.width;
    const lift = Math.min(130, target.top * .55, Math.abs(dx) * .16);
    const path = Array.from({ length: 25 }, (_, index) => {
      const t = index / 24;
      const arc = 4 * t * (1 - t);
      const x = dx * (1 - t);
      const y = dy * (1 - t) - lift * arc;
      const scale = start + (1 - start) * t;
      return {
        transform: `translate3d(${x}px,${y}px,0) scale(${scale}) rotateX(${18 * arc}deg) rotateY(${-12 * arc}deg)`,
        opacity: index === 24 ? 0 : 1,
      };
    });
    const travel = { duration: 820, easing: "cubic-bezier(.32,.04,.16,1)" };
    if (!motion.animate(flight, path, travel, true)) return false;
    const label = flight.firstElementChild;
    motion.animate(label, [
      { transform: `rotate(${angle}deg) scale(.54)` },
      { transform: `rotate(${angle + 115}deg) scale(.62)`, offset: .46 },
      { transform: `rotate(${button.hasAttribute("data-playing") ? 372 : 360}deg) scale(1)` },
    ], travel);
    motion.animate(ui.background.parentElement, [{ opacity: 0 }, { opacity: 1 }], { duration: 490 });
    motion.animate(ui.shell, [{ opacity: 0 }, { opacity: 1 }], { duration: 560, delay: 115, fill: "backwards" });
    motion.animate(ui.record, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 480, fill: "backwards" });
    return true;
  }

  return { position, syncPlayback, syncTrack, update, launch };
}
