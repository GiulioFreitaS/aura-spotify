const fallback = { primary: "#dba581", secondary: "#dba581" };
const palettes = new Map();

function sample(image) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, 24, 24);
  const { data } = ctx.getImageData(0, 0, 24, 24);
  const bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const high = Math.max(r, g, b), low = Math.min(r, g, b);
    if (data[i + 3] < 192 || high - low < 26 || high < 55 || low > 223) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = bins.get(key) ?? { rgb: [0, 0, 0], weight: 0 };
    const weight = 1 + (high - low) / 128;
    for (let j = 0; j < 3; j++) bin.rgb[j] += data[i + j] * weight;
    bin.weight += weight;
    bins.set(key, bin);
  }
  // Preserve the existing accent. Compare chromaticity so shadows of the
  // same hue do not count as a second light.
  const ranked = [...bins.values()].sort((a, b) => b.weight - a.weight);
  const first = ranked[0];
  if (!first) return fallback;
  const hex = bin => "#" + bin.rgb.map(v => Math.round(v / bin.weight).toString(16).padStart(2, "0")).join("");
  const chroma = ({ rgb }) => {
    const min = Math.min(...rgb);
    const range = Math.max(...rgb) - min;
    return rgb.map(v => (v - min) / range);
  };
  const base = chroma(first);
  const second = ranked.find(bin => bin.weight >= first.weight * .04 &&
    chroma(bin).some((v, i) => Math.abs(v - base[i]) > .55));
  return { primary: hex(first), secondary: hex(second || first) };
}

async function read(source) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.referrerPolicy = "no-referrer";
  image.src = source;
  let timer;
  try {
    await Promise.race([image.decode(), new Promise((_, reject) => {
      timer = setTimeout(() => { image.removeAttribute("src"); reject(new Error("Artwork timeout")); }, 4000);
    })]);
    return sample(image);
  } finally {
    clearTimeout(timer);
  }
}

// One shared promise per URL, including in-flight reads. A failed decode
// gets one retry, then leaves the cache so later visits can recover.
export function paletteForArtwork(source) {
  if (!source) return Promise.resolve(fallback);
  if (palettes.has(source)) return palettes.get(source);
  const pending = read(source).catch(async () => {
    await new Promise(resolve => setTimeout(resolve, 350));
    if (palettes.get(source) !== pending) return fallback;
    return read(source);
  }).catch(() => {
    if (palettes.get(source) === pending) palettes.delete(source);
    return fallback;
  });
  if (palettes.size >= 32) palettes.delete(palettes.keys().next().value);
  palettes.set(source, pending);
  return pending;
}

export function createAmbient({ dialog, ui, signal }) {
  let layer, key, revision = 0, wave;
  function clear() {
    revision++;
    key = undefined;
    wave?.cancel();
    wave = undefined;
    layer?.remove();
    layer = undefined;
    ui.record.style.removeProperty("--aura-rim");
    ui.record.removeAttribute("data-ambient");
  }

  function update({ source, manual, enabled, reduced, playing }) {
    if (!enabled || signal.aborted) {
      if (layer) clear();
      return;
    }
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "aura-ambient";
      layer.setAttribute("aria-hidden", "true");
      for (const name of ["upper", "lower", "echo", "pulse"]) {
        const light = document.createElement("span");
        light.className = "aura-light-" + name;
        layer.append(light);
      }
      dialog.querySelector(".aura-background").after(layer);
    }
    layer.toggleAttribute("data-paused", !playing);
    layer.toggleAttribute("data-still", reduced);
    const mode = reduced ? "still" : "live";
    if (ui.record.dataset.ambient !== mode) ui.record.dataset.ambient = mode;
    if (reduced) wave?.cancel();
    const next = manual || source || "";
    if (next === key) return;
    key = next;
    const id = ++revision;
    const paint = ({ primary, secondary }) => {
      if (id !== revision || signal.aborted) return;
      const changed = layer.style.getPropertyValue("--aura-upper") !== primary ||
        layer.style.getPropertyValue("--aura-lower") !== secondary;
      if (!changed) return;
      layer.style.setProperty("--aura-upper", primary);
      layer.style.setProperty("--aura-lower", secondary);
      ui.record.style.setProperty("--aura-rim", primary);
      wave?.cancel();
      if (!layer.hasAttribute("data-still") && !dialog.matches("[data-album-open], [data-cinema]")) {
        try {
          wave = layer.lastElementChild.animate([
            { transform: "scale(.25)", opacity: 0 },
            { opacity: .18, offset: .35 },
            { transform: "scale(1.45)", opacity: 0 },
          ], { duration: 1750, delay: 120, easing: "cubic-bezier(.45,0,.55,1)" });
        } catch { /* Keep the static palette on hosts without Web Animations. */ }
      }
    };
    if (manual) paint({ primary: manual, secondary: manual });
    else paletteForArtwork(source).then(paint);
  }
  signal.addEventListener("abort", clear, { once: true });
  return { update, clear };
}
