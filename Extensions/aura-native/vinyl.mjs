const DURATION = 1380;
const DIAMETER = 321;
const STEPS = 48;

function ease(value) {
  const p = Math.min(1, Math.max(0, value));
  return p ** 3 * (10 + p * (6 * p - 15));
}

// V3 uses two front-facing circles. Only the outer shells travel. The live
// .aura-disc keeps its own CSS animation and clock through the entire exchange.
function pose(incoming, time) {
  const p = ease(time);
  const spread = Math.sin(Math.PI * p);
  const arc = Math.sin(2 * Math.PI * p) * spread;
  const lift = incoming ? .88 * spread : 1.05 * Math.sin(Math.PI * ease(time * DURATION / 1220));
  const radius = incoming ? 126 + 34.5 * p + 2 * spread : 160.5 - 38 * p - 18 * spread;
  return {
    x: incoming ? 296 * spread + 32 * arc : -36 * spread + 33 * arc,
    y: incoming ? -62 * spread : 69 * spread,
    size: radius / 160.5 * (1 + lift * .045),
    lift,
  };
}

function frames(incoming, unit, horizontal, start) {
  const result = [];
  for (let i = 0; i <= STEPS; i++) {
    const offset = i / STEPS;
    const point = pose(incoming, offset);
    if (start) {
      const weight = 1 - ease(offset * 2);
      point.x += start.x * weight;
      point.y += start.y * weight;
      point.size += (start.size - 1) * weight;
      point.lift += start.lift * weight;
    }
    const { x, y, size, lift } = point;
    const frame = {
      offset,
      transform: `translate(${x * horizontal}px, ${y * unit}px) scale(${size})`,
      opacity: incoming ? ease(ease(offset) / .032) : ease((1 - ease(offset)) / .03),
      zIndex: incoming ? 1 : offset < .5 ? 2 : 0,
      boxShadow: "0 0 0 1px rgb(246 235 226 / 38%), 0 0 0 4px rgb(18 14 21 / 68%), " +
        `${-6 * lift * unit}px ${(19 + 15 * lift) * unit}px ${(28 + 20 * lift) * unit}px rgb(8 5 10 / 67%)`,
    };
    // Two coincident frames make the depth change discrete at 690 ms.
    if (!incoming && offset === .5) result.push({ ...frame, zIndex: 2 });
    result.push(frame);
  }
  return result;
}

function snapshotRecord(ui) {
  const shell = document.createElement("div");
  shell.className = "aura-vinyl-exit";
  shell.inert = true;
  shell.setAttribute("aria-hidden", "true");
  Object.assign(shell.style, {
    position: "absolute", inset: "0", borderRadius: "50%", pointerEvents: "none",
    background: "#15131a", boxShadow: getComputedStyle(ui.record).boxShadow, zIndex: "2",
  });
  const label = document.createElement("div");
  label.className = "aura-label";
  const image = ui.cover.cloneNode(false);
  image.removeAttribute("data-aura");
  image.removeAttribute("id");
  label.append(image);
  const reflection = document.createElement("div");
  const gloss = getComputedStyle(ui.record, "::after");
  Object.assign(reflection.style, {
    position: "absolute", inset: "0", borderRadius: "inherit",
    backgroundImage: gloss.backgroundImage, boxShadow: gloss.boxShadow, opacity: gloss.opacity,
  });
  shell.append(label, reflection);
  return shell;
}

function snapshotText(ui) {
  const track = ui.title.parentElement;
  const copy = track.cloneNode(false);
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, {
    position: "absolute", pointerEvents: "none", top: track.offsetTop + "px",
    left: track.offsetLeft + "px", width: track.offsetWidth + "px",
  });
  // Never duplicate controls, focus targets, identifiers or live regions.
  for (const node of [ui.state, ui.title, ui.artist, ui.album]) {
    if (!node || node.hidden) continue;
    const line = node.cloneNode(false);
    for (const key of ["id", "tabindex", "aria-live", "data-aura"]) line.removeAttribute(key);
    line.textContent = node.textContent;
    copy.append(line);
  }
  return copy;
}

export function createVinylExchange({ dialog, ui, signal }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active;
  let carry;

  function cancel() {
    const run = active;
    if (!run) return;
    active = undefined;
    // syncTrack can cancel and replace a flight in the same turn. Remember
    // the foreground pose for that turn only, without keeping a live overlay.
    const time = (run.flight?.currentTime ?? 0) / DURATION;
    if (run.shell && time < 1) {
      carry = { url: run.next, shell: time < .5 ? run.shell : null, start: pose(time >= .5, time) };
      queueMicrotask(() => { carry = undefined; });
    }
    clearTimeout(run.timer);
    run.events.abort();
    run.observer?.disconnect();
    for (const animation of run.animations) animation.cancel();
    run.shell?.remove();
    run.text?.remove();
  }

  function exchange({ previous, next }) {
    cancel();
    const resume = carry?.url === previous ? carry : null;
    carry = undefined;
    const { record, cover, hero, title } = ui;
    if (signal.aborted || document.hidden || !dialog.open || hero.hidden || dialog.hasAttribute("data-cinema") ||
        !record.isConnected || !previous || !next || typeof record.animate !== "function") return false;
    if (previous === next) return true;
    if (!resume?.shell && (cover.hidden || !cover.naturalWidth || cover.getAttribute("src") !== previous)) return false;

    const run = { next, animations: [], events: new AbortController() };
    active = run;
    const options = { signal: run.events.signal };
    const stop = () => { if (active === run) cancel(); };
    const animate = (node, keys, duration, delay = 0) => {
      const effect = node.animate(keys, { duration, delay, fill: "both" });
      run.animations.push(effect);
      return effect;
    };
    try {
      const width = record.offsetWidth;
      if (!width) { cancel(); return false; }
      const unit = width / DIAMETER;
      const bounds = hero.getBoundingClientRect();
      const origin = record.parentElement.getBoundingClientRect();
      const room = bounds.right - origin.left - origin.width / 2 - 8;
      const horizontal = Math.min(unit, Math.max(0, (room - width * .48) / 300));
      const subtle = reduced.matches || dialog.hasAttribute("data-reduced") || horizontal < unit * .62;
      const track = title.parentElement;
      run.shell = resume?.shell || snapshotRecord(ui);
      record.after(run.shell);
      if (!subtle) {
        run.text = snapshotText(ui);
        track.after(run.text);
        const spin = record.querySelector(".aura-disc")?.getAnimations?.()
          .find(effect => effect.animationName === "aura-vinyl-rotation");
        if (spin) {
          const rotation = animate(run.shell.firstElementChild, [
            { transform: "rotate(0turn)" }, { transform: "rotate(1turn)" },
          ], 24000);
          rotation.effect.updateTiming({ iterations: Infinity });
          const syncSpin = () => {
            if (dialog.hasAttribute("data-playing")) rotation.play();
            else rotation.pause();
            rotation.currentTime = spin.currentTime ?? 0;
          };
          syncSpin();
          run.observer = new MutationObserver(syncSpin);
          run.observer.observe(dialog, { attributes: true, attributeFilter: ["data-playing"] });
        }
      }
      const hold = animate(record, { opacity: [0, 0] }, 1);
      const hideText = run.text && animate(track, { opacity: [0, 0] }, 1);
      function begin() {
        if (active !== run || run.flight || cover.getAttribute("src") !== next) return;
        if (!cover.complete || !cover.naturalWidth) return;
        try {
          clearTimeout(run.timer);
          hold.cancel();
          hideText?.cancel();
          if (subtle) {
            run.flight = animate(run.shell, { opacity: [1, 0] }, 150);
          } else {
            run.flight = animate(record, frames(true, unit, horizontal), DURATION);
            animate(run.shell, frames(false, unit, horizontal, resume?.start), DURATION);
            const fade = Array.from({ length: 17 }, (_, i) => {
              const p = ease(i / 16);
              return { opacity: 1 - p, translate: 38 * unit * p + "px 0" };
            });
            animate(run.text, fade, 420, 30);
            animate(track, fade.reverse(), 450, 880);
          }
          run.flight.addEventListener("finish", stop, options);
          run.flight.addEventListener("cancel", stop, options);
          run.timer = setTimeout(stop, (subtle ? 150 : DURATION) + 250);
        } catch { stop(); }
      }
      cover.addEventListener("load", begin, options);
      cover.addEventListener("error", stop, options);
      run.shell.querySelector("img").addEventListener("error", stop, options);
      // The owner assigns the real source after exchange() returns. Cached
      // artwork can be ready before its load event. Never wait indefinitely.
      run.timer = setTimeout(stop, 500);
      queueMicrotask(begin);
      return true;
    } catch {
      stop();
      return false;
    }
  }

  for (const target of [document, window, dialog, reduced]) {
    const event = target === document ? "visibilitychange" : target === window ? "resize" :
      target === dialog ? "close" : "change";
    target.addEventListener(event, cancel, { signal });
  }
  signal.addEventListener("abort", cancel, { once: true });
  return { exchange, cancel };
}
