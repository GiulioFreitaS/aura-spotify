const PAGE_SIZE = 32;
const EASE_OUT = "cubic-bezier(.22,.8,.25,1)";
const EASE_IN_OUT = "cubic-bezier(.42,0,.18,1)";

function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function artists(item) {
  const list = item?.artists?.items ?? item?.artists;
  if (!Array.isArray(list)) return item?.artist?.name || "";
  return list.map((artist) => artist?.profile?.name || artist?.name).filter(Boolean).join(", ");
}

function imageOf(item, artworkUrl, fullSize = false) {
  const sources = item?.images ?? item?.coverArt?.sources ?? item?.album?.images ?? item?.albumOfTrack?.coverArt?.sources;
  if (!Array.isArray(sources)) return "";
  const images = sources.filter(image => image && (image.url || image.uri));
  if (!images.length) return "";
  const image = fullSize
    ? images.reduce((best, next) => (next.width || 0) > (best.width || 0) ? next : best)
    : images.find((im) => im.width >= 160 && im.width <= 320) || images[0];
  return artworkUrl(image?.url || image?.uri) || artworkUrl(images[0]?.url || images[0]?.uri);
}

function releaseImage({ banner, cover }) {
  const image = new Image();
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.decoding = "async";
  image.onerror = () => {
    if (image.getAttribute("src") === cover) image.remove();
    else image.src = cover;
  };
  image.src = banner || cover;
  return image;
}

async function readPage({ Platform, GraphQL }, view) {
  const range = { offset: view.offset, limit: PAGE_SIZE };
  const library = Platform.LibraryAPI;
  switch (view.kind) {
    case "library": {
      if (view.filter !== "all") {
        const id = library.getContentsPrimaryFilterId?.(view.filter);
        if (id != null) range.filters = [id];
      }
      return library.getContents(range);
    }
    case "folder":
      return library.getContents({ ...range, folderUri: view.uri });
    case "favorites":
      return library.getTracks(range);
    case "playlist":
      return Platform.PlaylistAPI.getContents(view.uri, range);
    case "album": {
      const query = GraphQL.Definitions.queryAlbumTracks ?? GraphQL.Definitions.getAlbum;
      const response = await GraphQL.Request(query, { uri: view.uri, ...range });
      const album = response?.data?.albumUnion;
      return album?.tracksV2 ?? album?.tracks;
    }
  }
}

export function createCatalog({ spicetify, ui, text, artworkUrl, drawIcon, formatTime, currentUri, control, hideCatalog, reveal, motion }) {
  let view;
  const history = [];
  const player = spicetify.Player;
  const moving = new Set();
  const dialog = ui.catalog.closest("#aura-immersive");
  let albumPackage;
  let albumJacket;
  let albumBackdrop;

  function stopFlight() {
    for (const node of moving) motion.stop(node);
    moving.clear();
  }

  function travel(node, frames, timing, temporary = false) {
    const animation = motion.animate(node, frames, timing, temporary);
    if (!animation) return;
    moving.add(node);
    animation.finished.then(() => moving.delete(node), () => moving.delete(node));
  }

  function refreshEffects() {
    const album = view?.kind === "album";
    dialog.toggleAttribute("data-album-open", album);
    const enabled = album && dialog.hasAttribute("data-album-experience");
    if (enabled === Boolean(albumPackage)) return;
    stopFlight();
    if (!enabled) {
      albumPackage.replaceWith(ui.releaseDisc);
      albumPackage = albumJacket = undefined;
      if (albumBackdrop) {
        if (view && motion?.active() && albumBackdrop.naturalWidth) {
          travel(albumBackdrop, [{ opacity: getComputedStyle(albumBackdrop).opacity }, { opacity: 0 }],
            { duration: 650 }, true);
        } else albumBackdrop.remove();
        albumBackdrop = undefined;
      }
      return;
    }

    // Keep the original record and its label, including the no-art fallback.
    albumPackage = element("div", "aura-album-package");
    albumPackage.setAttribute("aria-hidden", "true");
    const pair = element("div", "aura-album-pair");
    albumJacket = element("div", "aura-album-jacket");
    const art = thumbnail("", "album");
    albumJacket.append(art);
    ui.releaseDisc.before(albumPackage);
    pair.append(ui.releaseDisc, albumJacket);
    albumPackage.append(pair);

    if (!view.cover) return;
    art.append(releaseImage(view));
    albumBackdrop = releaseImage(view);
    albumBackdrop.className = "aura-album-backdrop";
    albumBackdrop.setAttribute("aria-hidden", "true");
    ui.shell.before(albumBackdrop);
  }

  function captureDisc() {
    if (!motion?.active() || ui.releaseDisc.hidden) return;
    const copy = ui.releaseDisc.cloneNode(true);
    try {
      const time = ui.releaseRotor.getAnimations?.()[0]?.currentTime;
      if (Number.isFinite(time)) copy.firstElementChild.style.animationDelay = -time + "ms";
    } catch { /* The record can still travel without matching the current angle. */ }
    const jacket = albumJacket && { rect: albumJacket.getBoundingClientRect(), copy: albumJacket.cloneNode(true) };
    return { rect: ui.releaseDisc.getBoundingClientRect(), copy, jacket };
  }

  function captureSleeve(button) {
    if (!motion?.active() || !button || button.dataset.kind === "folder") return;
    const art = button.querySelector(".aura-catalog-art");
    const record = button.querySelector(".aura-sleeve-disc");
    const rect = art.getBoundingClientRect();
    if (!rect.width) return;
    return { art: art.cloneNode(true), slot: art.parentElement, rect, playlist: button.dataset.kind === "playlist",
      disc: record?.getBoundingClientRect() ?? rect };
  }

  // Carry the sleeve first, then slide the record out behind its front edge.
  // Sample the same arc in reverse on return, even after a viewport resize.
  function flyAlbum(sleeve, disc, timing) {
    const from = sleeve.rect;
    const to = disc.jacket.rect;
    const arc = Math.min(52, to.width * .19);
    const smooth = (value) => {
      const t = Math.max(0, Math.min(1, value));
      return t * t * t * (10 + t * (6 * t - 15));
    };
    const mix = (a, b, t) => a + (b - a) * t;
    const center = rect => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    const start = center(from);
    const end = center(to);
    const recordStart = center(sleeve.disc);
    const recordEnd = center(disc.rect);
    const pose = (origin, x, y, scale) =>
      `translate(${x - origin.x}px, ${y - origin.y}px) scale(${scale})`;
    const jacketFrames = [];
    const recordFrames = [];
    for (let i = 0; i <= 30; i++) {
      const progress = i / 30;
      const carry = smooth(progress / .64);
      const pull = smooth((progress - .4) / .6);
      const lift = arc * Math.sin(Math.PI * carry);
      const x = mix(start.x, end.x, carry);
      const y = mix(start.y, end.y, carry) - lift;
      const discX = mix(recordStart.x, end.x, carry) + (recordEnd.x - end.x) * pull;
      const discY = mix(recordStart.y, end.y, carry) + (recordEnd.y - end.y) * pull - lift - 9 * Math.sin(Math.PI * pull);
      jacketFrames.push({ transform: pose(end, x, y, mix(from.width / to.width, 1, carry)) });
      recordFrames.push({ transform: pose(recordEnd, discX, discY, mix(sleeve.disc.width / disc.rect.width, 1, carry)) });
    }
    travel(disc.copy, recordFrames, timing, true);
    travel(disc.jacket.copy, jacketFrames, timing, true);
  }

  // Both directions use the same path. Only the sleeve and record travel above
  // the panel, so a slow track request never holds up navigation or playback.
  function flyRecord(sleeve, disc, back = false) {
    if (!motion?.active() || !sleeve || !disc?.rect.width) return;
    const stage = ui.catalog.getBoundingClientRect();
    const from = sleeve.disc;
    const to = disc.rect;
    const jacket = sleeve.art;
    const vinyl = disc.copy;
    const packageFlight = Boolean(disc.jacket?.rect.width);
    const duration = packageFlight ? 1560 : (back ? 610 : 850) + (sleeve.playlist ? 100 : 0);
    const direction = back ? "reverse" : "normal";
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    const scale = from.width / to.width;
    const side = from.right + from.width * .55 > stage.right ? -1 : 1;
    function place(node, rect) {
      node.removeAttribute("data-aura");
      node.querySelectorAll("[data-aura]").forEach(child => child.removeAttribute("data-aura"));
      node.classList.add("aura-in-flight");
      Object.assign(node.style, { left: rect.left - stage.left + "px", top: rect.top - stage.top + "px",
        width: rect.width + "px", height: rect.height + "px" });
      ui.catalog.append(node);
    }
    place(vinyl, to);
    const pose = (x, y, size, angle) => `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${size})`;
    const arc = Math.min(76, from.width * .48);
    const lift = from.top < stage.top + arc ? arc * .52 : -arc;
    const timing = { duration, direction, easing: "linear" };
    if (packageFlight) {
      place(disc.jacket.copy, disc.jacket.rect);
      flyAlbum(sleeve, disc, timing);
    } else if (sleeve.playlist) {
      // The stack opens towards the inside of the panel, then folds into the record.
      const spread = Math.min(80, from.width * .58);
      const x = Math.max(stage.left - from.left + spread, Math.min(
        stage.right - from.right - spread, -dx * .28));
      const y = dy > 0 ? -arc : arc * .55;
      for (const sign of [-1, 1]) {
        const leaf = element("span", "aura-fan-leaf");
        leaf.setAttribute("aria-hidden", "true");
        leaf.dataset.side = sign < 0 ? "left" : "right";
        place(leaf, sleeve.rect);
        travel(leaf, [
          { transform: pose(from.width * .08, 0, .96, 4), easing: EASE_OUT },
          { transform: pose(x + sign * spread, y + 10, .92, sign * 26), opacity: 1, offset: .29, easing: EASE_IN_OUT },
          { transform: pose(x - dx * .16, y - 12, .58, -sign * 45), opacity: 0, offset: .55 },
          { opacity: 0 },
        ], timing, true);
      }
      place(jacket, sleeve.rect);
      travel(jacket, [
        { transform: "none", easing: EASE_OUT },
        { transform: pose(x, y - 9, 1.07, 0), opacity: 1, offset: .27, easing: EASE_IN_OUT },
        { transform: pose(x, y - 9, .78, 14), opacity: 0, offset: .51 },
        { opacity: 0 },
      ], timing, true);
      travel(vinyl, [
        { transform: pose(dx, dy, scale * .72, 185), opacity: 0, easing: EASE_OUT },
        { transform: pose(dx + x, dy + y - 9, scale * .9, 165), opacity: 1, offset: .28, easing: EASE_IN_OUT },
        { transform: pose(dx * .54, dy * .54 + y, Math.max(.86, scale), 85), offset: .57, easing: EASE_OUT },
        { transform: pose(0, 0, 1, 0) },
      ], timing, true);
    } else {
      place(jacket, sleeve.rect);
      travel(vinyl, [
        { transform: pose(dx, dy, scale, -225), easing: "cubic-bezier(.28,0,.34,1)" },
        { transform: pose(dx + side * arc, dy + lift * .6, scale * 1.09, -166), offset: .27, easing: EASE_IN_OUT },
        { transform: pose(0, -4, 1.035, -8), offset: .78, easing: "ease-out" },
        { transform: pose(0, 0, 1, 0) },
      ], timing, true);
      travel(jacket, [
        { transform: "none", opacity: 1 },
        { transform: pose(-side * arc * .35, 7, 1.02, -7 * side), opacity: 1, offset: .17 },
        { transform: pose(-side * arc * .82, 24, .86, -13 * side), opacity: 0, offset: .39 },
        { opacity: 0 },
      ], timing, true);
    }
    if (back) {
      travel(ui.catalogList, [{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], { duration: 320 });
      travel(sleeve.slot, [{ opacity: 0 }, { opacity: 0, offset: packageFlight ? .95 : .81 }, { opacity: 1 }],
        { duration, easing: "linear" });
    } else {
      travel(packageFlight ? albumPackage : ui.releaseDisc,
        [{ opacity: 0 }, { opacity: 0, offset: .95 }, { opacity: 1 }], { duration, easing: "linear" });
      travel(ui.releaseHeading, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: packageFlight ? 430 : 170, fill: "backwards" });
      travel(ui.catalogTitle.parentElement, [{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }],
        { duration: 420, delay: packageFlight ? 560 : 255, fill: "backwards" });
    }
  }

  function setBanner(source) {
    const banner = ui.catalogBanner;
    if (source && banner.firstElementChild?.src === source) return;
    banner.replaceChildren();
    banner.hidden = !source;
    if (!source) return;
    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.hidden = true;
    image.onload = () => { image.hidden = false; };
    image.onerror = () => {
      if (image.parentElement === banner) setBanner("");
    };
    banner.append(image);
    image.src = source;
  }

  function thumbnail(source, icon) {
    const art = element("span", "aura-catalog-art");
    art.setAttribute("aria-hidden", "true");
    const placeholder = element("span", "aura-icon");
    drawIcon(placeholder, icon);
    art.append(placeholder);
    if (source) {
      const image = new Image();
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = source;
      art.append(image);
    }
    return art;
  }

  function label(title, subtitle) {
    const label = element("span", "aura-catalog-label");
    label.append(element("strong", "", title), element("span", "", subtitle));
    return label;
  }

  function card(item) {
    const kind = /^spotify:(?:user:[^:]+:)?(album|playlist|folder):/.exec(item?.uri)?.[1];
    if (!kind || (view.filter && view.filter !== "all" && view.filter !== kind &&
        !(view.filter === "playlist" && kind === "folder"))) return;
    const type = text[kind + "Type"];
    const title = item.name || type;
    const author = artists(item) || item.owner?.name;
    const info = [type, author].filter(Boolean).join(" · ");
    const cover = imageOf(item, artworkUrl);
    const button = element("button", "aura-catalog-card");
    button.dataset.kind = kind;
    button.type = "button";
    button.title = title;
    const sleeve = element("span", "aura-sleeve");
    const art = thumbnail(cover, kind === "album" ? "album" : "library");
    if (kind === "album") {
      const vinyl = element("span", "aura-sleeve-disc");
      vinyl.setAttribute("aria-hidden", "true");
      const tint = art.querySelector("img")?.cloneNode();
      if (tint) {
        tint.addEventListener("error", () => tint.remove(), { once: true });
        vinyl.append(tint);
      }
      sleeve.append(vinyl);
    }
    sleeve.append(art);
    button.append(sleeve, label(title, info));
    button.addEventListener("click", () => {
      history.push({ view, scroll: ui.catalogBody.scrollTop, index: [...ui.catalogList.children].indexOf(button) });
      const banner = kind === "folder" ? "" : imageOf(item, artworkUrl, true) || cover;
      load({ kind, title, info: author, uri: item.uri, cover, banner, offset: 0 }, null, captureSleeve(button));
    });
    return button;
  }

  async function playTrack(context, uri, uid) {
    if (context.kind === "favorites") {
      // Let Spotify continue through the full collection, even across catalog pages.
      return player.playUri("spotify:collection:tracks",
        { featureIdentifier: "your_library", referrerIdentifier: "your_library" },
        { skipTo: { uri }, useListPlatformPlay: true, fallbackToItemUriMatch: true });
    }
    const skipTo = uid ? { uri, uid } : { uri };
    await player.playUri(context.uri, { featureIdentifier: context.kind, referrerIdentifier: "other" }, { skipTo });
  }

  function row(item, index, track, ms) {
    const title = track.name || text.untitledTrack;
    const uri = track.uri || "";
    const button = element("button", "aura-catalog-track");
    button.type = "button";
    button.disabled = !/^spotify:(track|local):/.test(uri) || track.isPlayable === false || track.playability?.playable === false;
    button.dataset.uri = uri;
    button.title = title;
    const number = element("span", "aura-catalog-index", String(view.offset + index + 1));
    const play = element("span", "aura-icon");
    play.setAttribute("aria-hidden", "true");
    drawIcon(play, "play");
    button.append(number);
    if (view.kind !== "album") button.append(thumbnail(imageOf(track, artworkUrl) || view.cover, "album"));
    button.append(label(title, artists(track)), element("span", "aura-catalog-time", ms ? formatTime(ms) : ""), play);
    button.addEventListener("click", () => control(() => playTrack(view, uri, item.uid ?? track.uid)));
    return button;
  }

  function markCurrent() {
    if (!view?.tracks) return;
    const uri = currentUri();
    for (const button of ui.catalogList.children) {
      if (uri && button.dataset.uri === uri) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
  }

  function renderPage(saved, direction, departure, openedAt) {
    const { items, totalCount, totalLength } = view.page;
    const end = view.offset + items.length;
    const total = totalCount ?? totalLength;
    const hasNext = items.length > 0 && (Number.isFinite(total) ? end < total : items.length >= PAGE_SIZE);
    const entries = [];
    let duration = 0;
    items.forEach((item, index) => {
      if (!view.tracks) {
        const entry = card(item);
        if (entry) entries.push(entry);
        return;
      }
      const track = item?.track ?? item?.itemV2?.data ?? item;
      const ms = track?.duration?.totalMilliseconds ?? track?.duration?.milliseconds ?? track?.durationMs;
      duration += Number.isFinite(ms) ? ms : NaN;
      if (track) entries.push(row(item, index, track, ms));
    });
    if (!ui.releaseHeading.hidden) {
      const count = Number.isFinite(total) ? total : !hasNext ? end : null;
      const parts = [];
      if (count != null) parts.push(count + " " + (count === 1 ? text.singleSong : text.songCount));
      if (!view.offset && !hasNext && items.length && Number.isFinite(duration)) {
        parts.push(Math.ceil(duration / 60000) + " min");
      }
      ui.releaseStats.textContent = parts.join(" · ");
    }
    if (view.kind === "favorites" || view.kind === "library") {
      const count = !view.offset && !hasNext ? entries.length : total;
      if (Number.isFinite(count)) {
        const unit = view.kind === "favorites"
          ? (count === 1 ? text.singleSong : text.songCount)
          : (count === 1 ? text.libraryItem : text.libraryItems);
        ui.catalogCount.textContent = count + " " + unit;
        ui.catalogCount.hidden = false;
      }
    }
    if (view.kind === "favorites") {
      // Reuse the current page's artwork without requesting larger covers.
      const covers = new Set();
      for (const entry of entries) {
        const image = entry.querySelector("img");
        if (!image || covers.has(image.src)) continue;
        covers.add(image.src);
        const copy = image.cloneNode();
        copy.addEventListener("error", () => copy.remove(), { once: true });
        ui.likedCovers.append(copy);
        if (covers.size === 3) break;
      }
    }
    ui.catalogList.classList.toggle("is-grid", !view.tracks);
    ui.catalogList.replaceChildren(...entries);
    ui.catalogStatus.textContent = entries.length ? "" : text.catalogEmpty;
    ui.catalogPages.hidden = !view.offset && !hasNext;
    ui.catalogPrev.disabled = view.offset === 0;
    ui.catalogNext.disabled = !hasNext;
    const page = Math.floor(view.offset / PAGE_SIZE) + 1;
    const pages = Number.isFinite(total) ? Math.max(page, Math.ceil(total / PAGE_SIZE)) : hasNext ? "…" : page;
    ui.catalogRange.textContent = page + "/" + pages;
    markCurrent();
    ui.catalogBody.scrollTop = saved?.scroll ?? 0;
    if (saved) ui.catalogList.children[saved.index]?.focus({ preventScroll: true });
    if (departure) {
      flyRecord(captureSleeve(entries[saved.index]), departure, true);
    } else if (openedAt != null && motion.active()) {
      const playlist = view.kind === "playlist";
      const revealAt = albumPackage ? 560 : playlist ? 410 : 270;
      const delay = Math.max(0, revealAt - (performance.now() - openedAt));
      // Reveal only the viewport, even on pages containing dozens of rows.
      travel(ui.catalogBody, [
        { clipPath: "inset(0 0 100% 0)", opacity: 0 },
        { clipPath: "inset(0 0 0% 0)", opacity: 1 },
      ], { duration: albumPackage ? 820 : 530, delay, fill: "backwards", easing: "cubic-bezier(.25,.55,.25,1)" });
      entries.slice(0, playlist ? 2 : 4).forEach((entry, index) => travel(entry,
        [{ translate: "18px 0" }, { translate: "0 0" }],
        { delay: delay + index * (albumPackage ? 65 : 38), duration: 355, fill: "backwards" }));
    } else if (entries.length) reveal(direction);
  }

  async function load(next, saved, sleeve) {
    const departure = saved && captureDisc();
    stopFlight();
    motion?.stop(ui.catalogList);
    const openedAt = sleeve ? performance.now() : null;
    const changed = view?.uri !== next.uri;
    const returning = saved || (view && (next.kind === view.kind
      ? next.offset < view.offset
      : next.kind === "library" && view.kind === "favorites"));
    view = next;
    view.tracks = !["library", "folder"].includes(view.kind);
    const release = view.kind === "album" || view.kind === "playlist";
    if (release) ui.catalog.dataset.release = view.kind;
    else delete ui.catalog.dataset.release;
    ui.releaseDisc.hidden = ui.releaseKind.hidden = ui.releaseHeading.hidden = !release;
    ui.releaseKind.textContent = release ? text[view.kind + "Type"] : "";
    ui.releaseStats.textContent = "";
    if (changed) {
      ui.releaseCenter.replaceChildren();
      ui.releasePrint.replaceChildren();
      if (release && view.cover) {
        const tint = new Image();
        tint.alt = "";
        tint.referrerPolicy = "no-referrer";
        tint.className = "aura-release-tint";
        tint.onerror = () => tint.remove();
        tint.src = view.cover;
        ui.releasePrint.append(tint);
        ui.releaseCenter.append(releaseImage(view));
      }
    }
    ui.likedCovers.replaceChildren();
    ui.likedArt.hidden = view.kind !== "favorites";
    ui.catalogCount.hidden = true;
    setBanner(view.banner);
    ui.catalogTitle.textContent = view.title;
    ui.catalogTitle.title = view.title;
    ui.catalogInfo.textContent = view.info || "";
    ui.catalogInfo.hidden = !view.info;
    refreshEffects();
    ui.catalogFilters.hidden = view.kind !== "library";
    for (const pill of ui.catalogFilters.children) {
      pill.setAttribute("aria-pressed", String(pill.dataset.filter === view.filter));
    }
    ui.catalogTitle.focus({ preventScroll: true });
    ui.catalogRetry.hidden = true;
    ui.catalogPages.hidden = true;
    ui.catalogList.replaceChildren();
    ui.catalogStatus.textContent = text.catalogLoading;
    if (sleeve) flyRecord(sleeve, captureDisc());
    try {
      // Each navigation owns its request. A late response cannot replace another panel.
      const page = next.page ?? await readPage(spicetify, next);
      if (view !== next) return;
      if (!Array.isArray(page?.items)) throw new Error("Missing catalog items");
      view.page = page;
      renderPage(saved, returning ? -1 : 1, departure, openedAt);
    } catch {
      if (view !== next) return;
      ui.catalogStatus.textContent = text.catalogError;
      ui.catalogRetry.hidden = false;
      ui.catalogPages.hidden = !view.offset;
      ui.catalogRange.textContent = "";
      ui.catalogPrev.disabled = false;
      ui.catalogNext.disabled = true;
    }
  }

  function open(kind, filter = "all") {
    history.length = 0;
    load({ kind, filter: kind === "library" ? filter : undefined,
      title: kind === "library" ? text.library : text.likedSongs, offset: 0 });
  }

  function back() {
    const saved = history.pop();
    if (saved) load(saved.view, saved);
    else hideCatalog();
  }

  function clear() {
    stopFlight();
    ui.releaseCenter.replaceChildren();
    ui.releasePrint.replaceChildren();
    view = undefined;
    refreshEffects();
    history.length = 0;
    ui.likedCovers.replaceChildren();
    setBanner("");
    ui.catalogList.replaceChildren();
  }

  for (const pill of ui.catalogFilters.children) {
    pill.addEventListener("click", () => open("library", pill.dataset.filter));
  }
  const go = (offset) => load({ ...view, page: undefined, offset });
  ui.catalogRetry.addEventListener("click", () => go(view.offset));
  ui.catalogPrev.addEventListener("click", () => go(Math.max(0, view.offset - PAGE_SIZE)));
  ui.catalogNext.addEventListener("click", () => go(view.offset + view.page.items.length));
  return { open, back, clear, markCurrent, refreshEffects };
}
