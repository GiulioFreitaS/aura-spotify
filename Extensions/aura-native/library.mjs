const PAGE_SIZE = 32;

function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function artists(item) {
  const list = item?.artists?.items ?? item?.artists;
  if (!Array.isArray(list)) return item?.artist?.name || "";
  return list.map((artist) => artist.profile?.name || artist.name).filter(Boolean).join(", ");
}

function imageOf(item, artworkUrl, fullSize = false) {
  const images = item?.images ?? item?.coverArt?.sources ?? item?.album?.images ?? item?.albumOfTrack?.coverArt?.sources;
  if (!Array.isArray(images) || !images.length) return "";
  const image = fullSize
    ? images.reduce((best, next) => (next.width || 0) > (best.width || 0) ? next : best)
    : images.find((im) => im.width >= 160 && im.width <= 320) || images[0];
  return artworkUrl(image?.url || image?.uri) || artworkUrl(images[0]?.url || images[0]?.uri);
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

export function createCatalog({ spicetify, ui, text, artworkUrl, drawIcon, currentUri, control, hideCatalog, reveal }) {
  let view;
  const history = [];
  const player = spicetify.Player;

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
    const info = [type, artists(item) || item.owner?.name].filter(Boolean).join(" · ");
    const cover = imageOf(item, artworkUrl);
    const button = element("button", "aura-catalog-card");
    button.type = "button";
    button.title = title;
    button.append(thumbnail(cover, kind === "album" ? "album" : "library"), label(title, info));
    button.addEventListener("click", () => {
      history.push({ view, scroll: ui.catalogBody.scrollTop, index: [...ui.catalogList.children].indexOf(button) });
      const banner = kind === "folder" ? "" : imageOf(item, artworkUrl, true) || cover;
      load({ kind, title, info, uri: item.uri, cover, banner, offset: 0 });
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

  function row(item, index) {
    const track = item?.track ?? item?.itemV2?.data ?? item;
    if (!track) return;
    const title = track.name || text.untitledTrack;
    const uri = track.uri || "";
    const ms = track.duration?.totalMilliseconds ?? track.duration?.milliseconds ?? track.durationMs;
    const button = element("button", "aura-catalog-track");
    button.type = "button";
    button.disabled = !/^spotify:(track|local):/.test(uri) || track.isPlayable === false || track.playability?.playable === false;
    button.dataset.uri = uri;
    button.title = title;
    const number = element("span", "aura-catalog-index", String(view.offset + index + 1));
    const play = element("span", "aura-icon");
    play.setAttribute("aria-hidden", "true");
    drawIcon(play, "play");
    button.append(number, thumbnail(imageOf(track, artworkUrl) || view.cover, "album"),
      label(title, artists(track)), element("span", "aura-catalog-time", ms ? player.formatTime(ms) : ""), play);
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

  function renderPage(saved) {
    const { items, totalCount, totalLength } = view.page;
    const end = view.offset + items.length;
    const total = totalCount ?? totalLength;
    const hasNext = items.length > 0 && (Number.isFinite(total) ? end < total : items.length >= PAGE_SIZE);
    const entries = items.map(view.tracks ? row : card).filter(Boolean);
    ui.catalogList.classList.toggle("is-grid", !view.tracks);
    ui.catalogList.replaceChildren(...entries);
    ui.catalogStatus.textContent = entries.length ? "" : text.catalogEmpty;
    ui.catalogPages.hidden = !view.offset && !hasNext;
    ui.catalogPrev.disabled = view.offset === 0;
    ui.catalogNext.disabled = !hasNext;
    ui.catalogRange.textContent = (items.length ? (view.offset + 1) + "–" + end : "—") +
      (Number.isFinite(total) ? " / " + total : "");
    markCurrent();
    ui.catalogBody.scrollTop = saved?.scroll ?? 0;
    if (saved) ui.catalogList.children[saved.index]?.focus({ preventScroll: true });
    reveal();
  }

  async function load(next, saved) {
    view = next;
    view.tracks = !["library", "folder"].includes(view.kind);
    setBanner(view.banner);
    ui.catalogTitle.textContent = view.title;
    ui.catalogTitle.title = view.title;
    ui.catalogInfo.textContent = view.info || "";
    ui.catalogInfo.hidden = !view.info;
    ui.catalogFilters.hidden = view.kind !== "library";
    for (const pill of ui.catalogFilters.children) {
      pill.setAttribute("aria-pressed", String(pill.dataset.filter === view.filter));
    }
    ui.catalogTitle.focus({ preventScroll: true });
    ui.catalogRetry.hidden = true;
    ui.catalogPages.hidden = true;
    ui.catalogList.replaceChildren();
    ui.catalogStatus.textContent = text.catalogLoading;
    try {
      // Each navigation owns its request. A late response cannot replace another panel.
      const page = next.page ?? await readPage(spicetify, next);
      if (view !== next) return;
      if (!Array.isArray(page?.items)) throw new Error("Missing catalog items");
      view.page = page;
      renderPage(saved);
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
    view = undefined;
    history.length = 0;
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
  return { open, back, clear, markCurrent };
}
