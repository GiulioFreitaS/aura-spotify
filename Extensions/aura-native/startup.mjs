// Geometry from docs/media/after-hours/aura.svg, in local letter coordinates.
// The R is split at the midline (y = 92) along the same cubic as the mark.
const PIECES = [
  // name, x, y, width, height, motion in/out, contents in/out, engraved line
  ["main", 154, 4, 148, 176, 1420, 3250, 3020, 4410, "M29 0V108C29 169 119 169 119 108V0"],
  ["left", 0, 4, 148, 176, 1300, 3220, 3000, 4430, "M29 176V68C29 7 119 7 119 68V176"],
  ["right", 462, 4, 148, 176, 1330, 3300, 3050, 4460, "M29 176V68C29 7 119 7 119 68V176"],
  ["top", 308, 4, 148, 88, 1350, 3380, 3120, 4320],
  ["dock", 308, 92, 148, 88, 1380, 3530, 3260, 4610],
];
const R_LINE = "M29 176V24H79C134 24 134 97 79 97H29M74 97L117 176";
const SKEW = Math.tan(8 * Math.PI / 180);
const mix = (a, b, q) => a + (b - a) * q;
const progress = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
function ease(t, a, b) {
  const q = progress(t, a, b);
  return q * q * q * (q * (q * 6 - 15) + 10);
}

function svg(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

// Match anchors on the original glyph to a rounded rectangle. Keep the cutouts
// inside the outline as they close, even for very wide or narrow destinations.
function contour(key, q, rx, ry) {
  const p = (x, y, u, v) => `${mix(x, u, q).toFixed(3)} ${mix(y, v, q).toFixed(3)} `;
  const k = .448;
  const right = 148 - rx;
  const bottom = (key === "top" || key === "dock" ? 88 : 176) - ry;
  if (key === "top") {
    return "M" + p(0, 0, 0, ry) + "Q0 0 " + p(0, 0, rx, 0) + "L" + p(84, 0, right, 0) +
      "C" + p(140.966, 0, 148 - rx * k, 0) + p(162.17, 54.306, 148, ry * k) + p(141.14, 88, 148, ry) +
      // A small overlap prevents a hairline between the two antialiased edges.
      "L" + p(140.2, 89.6, 148, bottom) + "Q" + p(140.2, 89.6, 148, 88) + p(140.2, 89.6, right, 88) +
      "L" + p(0, 89.6, rx, 88) + "Q0 88 " + p(0, 88, 0, bottom) + "Z";
  }
  if (key === "dock") {
    return "M" + p(0, 0, 0, ry) + "Q0 0 " + p(0, 0, rx, 0) + "L" + p(141.14, 0, right, 0) +
      "C" + p(136.33, 7.71, 148 - rx * k, 0) + p(129.31, 14.35, 148, ry * k) + p(120, 19, 148, ry) +
      "L" + p(148, 88, 148, bottom) + "Q148 88 " + p(148, 88, right, 88) +
      "L" + p(89, 88, 80, 88) + "Q" + p(58, 23, 74, 88) + p(58, 23, 74, 88) +
      "L" + p(58, 88, 68, 88) + "L" + p(0, 88, rx, 88) + "Q0 88 " + p(0, 88, 0, bottom) + "Z";
  }
  // The U uses the same arch as the As, rotated half a turn.
  const notch = key === "main" ? 63 : 128;
  return "M" + p(0, 72, 0, ry) +
    "C" + p(0, 24, 0, ry * k) + p(37, 0, rx * k, 0) + p(74, 0, rx, 0) +
    "L" + p(74, 0, right, 0) +
    "C" + p(111, 0, 148 - rx * k, 0) + p(148, 24, 148, ry * k) + p(148, 72, 148, ry) +
    "L" + p(148, 176, 148, bottom) + "Q148 176 " + p(148, 176, right, 176) +
    "L" + p(90, 176, 80, 176) + "L" + p(90, notch, 80, 176) +
    (key === "main" ? "C" + p(90, 37, 80, 176) + p(58, 37, 68, 176) : "L") +
    p(58, notch, 68, 176) + "L" + p(58, 176, 68, 176) +
    "L" + p(0, 176, rx, 176) + "Q0 176 " + p(0, 176, 0, bottom) + "Z";
}

function createPiece(layer, [key, x, y, w, h, start, end, reveal, finish, line]) {
  const id = "aura-startup-cut-" + key;
  const mask = svg("mask", { id, maskUnits: "userSpaceOnUse", x: -2, y: -2, width: w + 4, height: h + 4 });
  const groove = svg("path", { d: line || R_LINE, fill: "none", stroke: "black", "stroke-width": 5 });
  if (key === "dock") groove.setAttribute("transform", "translate(0 -88)");
  mask.append(svg("rect", { width: w, height: h + 2, fill: "white" }), groove);
  const hole = key === "main" || key === "dock" ? null : svg("path", {
    d: key === "top" ? "M58 77H73C96 77 96 43 73 43H58Z" : "M58 92H90V63C90 37 58 37 58 63Z",
  });
  if (hole) mask.append(hole);
  const group = svg("g", { mask: `url(#${id})` });
  const path = svg("path", {
    d: contour(key, 0, 0, 0), fill: "#ffedce", "vector-effect": "non-scaling-stroke",
    stroke: "#ead2b7", "stroke-opacity": 0, "stroke-linejoin": "round",
  });
  if (key === "main") path.setAttribute("transform", "rotate(180 74 88)");
  group.append(path);
  layer.append(mask, group);

  // The renderer interpolates the five contours, including the two halves
  // of the R. Build these curves once, never serialize paths on an animation frame.
  function transform(time, box, viewport) {
    const { width: vw, height: vh, scale } = viewport;
    const move = ease(time, start, end - 100);
    const stretch = ease(time, start + (key === "main" ? 460 : 240), end);
    const skew = -8 * (1 - ease(time, start + 240, end - 270));
    const ox = vw / 2 + (x + w / 2 - 305 - SKEW * (y + h / 2 - 92)) * scale;
    const oy = vh * .47 + (y + h / 2 - 92) * scale;
    const sx = mix(scale, box.width / w, stretch);
    const sy = mix(scale, box.height / h, stretch);
    const cx = mix(ox, box.x + box.width / 2, move);
    const cy = mix(oy, box.y + box.height / 2, move);
    return `translate(${cx}px,${cy}px) scale(${sx},${sy}) skewX(${skew}deg) translate(${-w / 2}px,${-h / 2}px)`;
  }

  let travel, morph, positions, contours;
  function position(box, viewport) {
    if (!travel) group.style.transform = transform(start, box, viewport);
    positions = contours = undefined;
    if (travel) {
      prepare(box, viewport);
      travel.effect.setKeyframes(positions);
      morph.effect.setKeyframes(contours);
    }
  }

  function prepare(box, viewport) {
    if (positions) return;
    positions = Array.from({ length: 41 }, (_, i) => ({
      transform: transform(mix(start, end, i / 40), box, viewport),
    }));
    const r = Math.min(box.radius, box.width / 2, box.height / 2);
    contours = [
      { d: `path("${path.getAttribute("d")}")` },
      { d: `path("${contour(key, 1, r * w / box.width, r * h / box.height)}")` },
    ];
  }

  const cutEnd = (start + 240 + end - 270) / 2;
  function launch(box, viewport, animate) {
    prepare(box, viewport);
    travel = animate(group, positions, start, end, "linear");
    morph = animate(path, contours, start + 240, end - 270, "cubic-bezier(.46,0,.54,1)");
    animate(path, [
      { fill: "#ffedce", fillOpacity: 1, strokeOpacity: 0 },
      { fill: "#25222c", fillOpacity: .58, strokeOpacity: .3 },
    ], start + 180, start + 1150);
    animate(group, [{ opacity: 1 }, { opacity: 0 }],
      box.missing ? start + 260 : reveal - 80, box.missing ? start + 960 : end + 300);
    animate(groove, [{ strokeWidth: "5px" }, { strokeWidth: "0px" }], start + 300, cutEnd);
    if (hole) {
      hole.style.transformOrigin = key === "top" ? "72px 60px" : "74px 70px";
      animate(hole, [{ transform: "scale(1)" }, { transform: "scale(0)" }], start + 300, cutEnd);
    }
  }

  function unmask() {
    group.removeAttribute("mask");
    mask.remove();
  }
  return { key, position, prepare, launch, cutEnd, unmask, reveal, finish };
}

const GROUPS = {
  main: ".main-card-cardContainer, [data-testid='card-container'], [data-testid='tracklist-row']",
  left: ".main-yourLibraryX-listItem, [data-testid='library-row']",
  right: ".main-nowPlayingView-section, [data-testid='cover-art'], #lyrics-npv-section",
  top: ".main-globalNav-historyButtonsContainer, .main-globalNav-searchSection, .main-globalNav-contentRight, .aura-nav-clock",
  dock: ".main-nowPlayingBar-left, .main-nowPlayingBar-center, .main-nowPlayingBar-right",
};

function target(panel, key) {
  const box = panel?.getBoundingClientRect();
  if (box?.width > 2 && box.height > 2 && panel.dataset.rightSidebarHidden !== "true") {
    return { x: box.x, y: box.y, width: box.width, height: box.height,
      radius: parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0 };
  }
  // A collapsed sidebar still contributes its A to the mark, then fades away.
  const bar = key === "top" || key === "dock";
  const width = innerWidth * (bar ? .56 : .18);
  const height = innerHeight * (bar ? .08 : .76);
  return { missing: true, radius: 22, width, height,
    x: bar ? (innerWidth - width) / 2 : key === "left" ? 0 : innerWidth - width,
    y: bar ? (key === "top" ? 0 : innerHeight - height) : (innerHeight - height) / 2 };
}

const HOLD_AT = 1300;
const MIN_OPENING = 2300;
const MAX_WAIT = 6500;
const SETTLE = 300;

function ready({ panel, key, box }) {
  if (key === "right" && box.missing) return true;
  if (box.missing || !panel?.isConnected || panel.matches('[aria-busy="true"]')) return false;
  if (panel.querySelector('[role="main"][aria-busy="true"], main[aria-busy="true"], [data-testid="loading-indicator"]')) return false;
  // Empty React wrappers and the injected clock do not mean the controls have mounted.
  if (panel.querySelector('button, a[href], [role="button"], [role="listitem"], img')) return true;
  return key === "top" && panel.querySelector(".aura-nav-clock")
    ? !!panel.querySelector(":scope > :not(.aura-nav-clock)") : !!panel.textContent.trim();
}

// One instance per native layout. History changes, panel remounts and toggling
// the layout after launch must never replay the opening.
export function createStartup(signal, background, blocked, onSlow) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal, capture: true, passive: true };
  const animations = [];
  let layer, shade, pieces, frame, started, timer, lastFrame, stableSince;
  let elapsed = 0;
  let t = 0;
  let nextCheck = 0;
  let released = false;
  let pending = 0;
  let prepared = 0;
  let epoch, viewport, entrance;
  let slowFrames = 0;
  let underLoad = false;

  function stop() {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    document.documentElement.removeAttribute("data-aura-startup-hold");
    for (const animation of animations) animation.cancel();
    animations.length = 0;
    shade?.remove();
    layer?.remove();
    layer = shade = pieces = entrance = undefined;
  }

  // All effects use the same document timeline. An ordinary frame requires
  // no per-node work; only a renderer stall or a late mount needs rephasing.
  function schedule(node, frames, from, to, easing = "ease-in-out", fill = "backwards") {
    if (t >= to) return;
    const animation = node.animate(frames, { delay: from, duration: to - from, fill, easing });
    animation.startTime = epoch;
    animations.push(animation);
    return animation;
  }

  function shapeAnimation(node, frames, from, to, easing) {
    return schedule(node, frames, from, to, easing, "both");
  }

  function fade(node, from, to) {
    schedule(node, [{ opacity: 0, offset: 0 }], from, to);
  }

  function cascade({ panel, key, reveal, finish }) {
    const matches = panel.querySelectorAll(GROUPS[key]);
    const nodes = matches.length ? matches : panel.children;
    const count = Math.min(nodes.length, key === "main" ? 18 : 10);
    const step = (finish - reveal - 700) / Math.max(1, count);
    for (let i = 0; i < count; i++) {
      const from = reveal + step * (i + 1);
      fade(nodes[i], from, from + 700);
    }
  }

  function canRelease(now) {
    if (elapsed < MIN_OPENING - SETTLE) return false;
    if (now - started >= MAX_WAIT) return true;
    if (now < nextCheck) return false;
    if (!background.complete || !pieces.every(ready)) {
      stableSince = undefined;
      nextCheck = now + 90;
      return false;
    }
    stableSince ??= now;
    // Check the final stable frame on time, without waiting an extra poll.
    nextCheck = Math.min(now + 90, stableSince + SETTLE);
    return now - stableSince >= SETTLE;
  }

  function launch(clock) {
    // A suspended compositor can resume after the logical entrance has ended.
    // Always start the morph at the final logo scale.
    for (const animation of entrance) animation.finish();
    released = true;
    epoch = clock - HOLD_AT;
    for (const piece of pieces) piece.launch(piece.box, viewport, shapeAnimation);
    schedule(shade, [{ opacity: .47 }, { opacity: 0 }], HOLD_AT, 4800, "ease-in-out", "both");
    if (!underLoad && document.documentElement.hasAttribute("data-aura-native-local")) {
      // Keep the wallpaper as a texture instead of recomputing a fullscreen blur.
      schedule(background, [{ transform: "scale(1.07)" }, { transform: "scale(1)" }], 2900, 4620);
    }
  }

  function paint(now) {
    const gap = Math.max(0, now - lastFrame);
    lastFrame = now;
    // Preserve the five-piece morph under load. Drop secondary work first.
    slowFrames = gap > 48 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (!underLoad && slowFrames >= 4) {
      underLoad = true;
      onSlow?.();
    }
    const step = gap > 125 ? (underLoad ? Math.min(120, gap) : 40) : gap;
    const clock = document.timeline.currentTime ?? now;
    if (!released) {
      elapsed = underLoad ? now - started : elapsed + step;
      if (elapsed >= HOLD_AT && prepared < pieces.length) {
        const piece = pieces[prepared++];
        piece.prepare(piece.box, viewport);
      }
      if (gap > 60 && !underLoad) stableSince = undefined;
      if (!canRelease(now) || elapsed < MIN_OPENING) return;
      t = HOLD_AT;
      launch(clock);
      return;
    }
    const previous = t;
    t += step;
    if (t >= 4800) return stop();
    if (Math.abs(clock - epoch - t) > 32) {
      epoch = clock - t;
      for (const animation of animations) animation.startTime = epoch;
    }
    // Spread the cascade setup across the quiet lead-in, before any panel is visible.
    if (pending < pieces.length) revealPanel(pieces[pending++]);
    if (previous < 2600 && t >= 2600) {
      document.documentElement.removeAttribute("data-aura-startup-hold");
    }
    for (const piece of pieces) {
      if (previous < piece.cutEnd && t >= piece.cutEnd) piece.unmask();
    }
  }

  function tick(now) {
    try {
      paint(now);
      if (!lifetime.signal.aborted) frame = requestAnimationFrame(tick);
    } catch (error) {
      stop();
      console.warn("[AURA] Abertura interrompida.", error);
    }
  }

  function revealPanel(piece) {
    if (!piece.panel || piece.revealed === piece.panel) return;
    piece.revealed = piece.panel;
    fade(piece.panel, piece.reveal - 100, piece.reveal + 500);
    if (!underLoad) cascade(piece);
  }

  function begin(short) {
    started = performance.now();
    reduced.addEventListener("change", stop, options);
    shade = document.createElement("div");
    shade.className = "aura-startup-shade";
    shade.setAttribute("aria-hidden", "true");
    document.body.append(shade);
    if (short) {
      const fadeOut = shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" });
      fadeOut.onfinish = stop;
      timer = setTimeout(stop, 400);
      return;
    }
    timer = setTimeout(stop, MAX_WAIT + 4000);
    layer = svg("svg", { class: "aura-startup", "aria-hidden": "true", focusable: "false" });
    pieces = PIECES.map(piece => createPiece(layer, piece));
    document.body.append(layer);
    document.documentElement.setAttribute("data-aura-startup-hold", "");
    // Run the entrance independently while Spotify builds the document.
    entrance = [
      shade.animate([{ opacity: 1 }, { opacity: .47 }], { duration: 1000, fill: "both", easing: "ease-in-out" }),
      layer.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 60, duration: 700, fill: "both", easing: "ease-in-out" }),
      layer.animate([{ transform: "scale(.87)" }, { transform: "none" }],
        { delay: 60, duration: 1040, fill: "both", easing: "cubic-bezier(.22,.68,.25,1)" }),
    ];
    lastFrame = started;
    frame = requestAnimationFrame(tick);
  }

  for (const event of ["pointerdown", "keydown", "wheel", "click", "pagehide"]) window.addEventListener(event, stop, options);
  document.addEventListener("visibilitychange", stop, options);
  signal.addEventListener("abort", stop, options);

  function update(panels, config) {
    if (lifetime.signal.aborted) return;
    if (!config.nativeLayout || (layer && config.reduceMotion) || blocked()) return stop();
    if (!panels.root || !panels.main) return;
    try {
      if (started === undefined) begin(config.reduceMotion || reduced.matches);
      if (!pieces) return;
      const resized = viewport?.width !== innerWidth || viewport?.height !== innerHeight;
      if (resized) viewport = { width: innerWidth, height: innerHeight,
        scale: Math.min(innerWidth * .53 / 625, innerHeight * .52 / 176) };
      for (const piece of pieces) {
        const panel = panels[piece.key];
        const box = target(panel, piece.key);
        if (resized || piece.panel !== panel || !piece.box || box.missing !== piece.box.missing ||
            ["x", "y", "width", "height"].some(key => Math.abs(box[key] - piece.box[key]) > 1)) {
          stableSince = undefined;
          piece.box = box;
          piece.position(box, viewport);
        }
        if (piece.panel === panel) continue;
        piece.panel = panel;
        if (released) revealPanel(piece);
      }
    } catch (error) {
      stop();
      console.warn("[AURA] Abertura indisponível.", error);
    }
  }
  update.active = () => !lifetime.signal.aborted;
  update.stop = stop;
  return update;
}
