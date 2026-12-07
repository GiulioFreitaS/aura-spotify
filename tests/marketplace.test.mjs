import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { chromium } from "playwright";

const asset = (file) => new URL("../" + file, import.meta.url);
const manifest = JSON.parse(await readFile(asset("manifest.json"), "utf8"));
const bundle = await readFile(asset("dist/marketplace/aura.js"), "utf8");
const stylesheet = await readFile(asset(manifest.usercss), "utf8");
const wallpaper = await readFile(asset(manifest.preview));
const albumArt = "https://i.scdn.co/image/aura-test-cover";

test("o manifesto aponta para o tema, a paleta, a prévia e o bundle público", async () => {
  assert.equal(manifest.name, "AURA");
  assert.equal(manifest.include.length, 1);
  const script = new URL(manifest.include[0]);
  assert.equal(script.protocol, "https:");
  assert.equal(script.pathname.split("/").at(-1), "aura.js");
  assert.match(await readFile(asset(manifest.schemes), "utf8"), /^\[Vinil\]/m);
  assert.ok((await readFile(asset(manifest.readme))).length > 0);
  assert.ok(wallpaper.length > 0);
  assert.match(bundle, /Copyright \(C\) 2011-2015 by Vitaly Puzrin/);
  assert.doesNotMatch(bundle, /(?:bridge-config\.mjs|\/layout\/v1|Desktop ao vivo)/);
});

async function prepareBundle(t, locale, savedSettings = {}, marketplaceCss) {
  const browser = await chromium.launch({ executablePath: process.env.AURA_TEST_CHROMIUM });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(albumArt, (route) => route.fulfill({
    contentType: "image/png",
    headers: { "Access-Control-Allow-Origin": "*" },
    body: wallpaper,
  }));
  await page.route("https://lrclib.net/api/get?*", (route) => route.fulfill({
    headers: { "Access-Control-Allow-Origin": "*" },
    json: {
      id: 42,
      trackName: "Faixa de teste",
      artistName: "Artista de teste",
      albumName: "Álbum de teste",
      duration: 180,
      instrumental: false,
      syncedLyrics: "[00:01.00]Linha de teste",
    },
  }));

  await page.setContent('<main id="main"></main>');
  const style = await page.addStyleTag({ content: marketplaceCss ?? stylesheet });
  if (marketplaceCss) await style.evaluate((node) => node.classList.add("marketplaceUserCSS"));
  await page.evaluate(({ artwork, locale, savedSettings }) => {
    const track = {
      uri: "spotify:track:auratest",
      name: "Faixa de teste",
      artists: [{ name: "Artista de teste" }],
      metadata: { album_title: "Álbum de teste", image_url: artwork },
    };
    const preferences = new Map([["aura:preferences", JSON.stringify({
      version: 4, nativeLayout: true, nativeCutouts: true, reduceMotion: true, ...savedSettings,
    })]]);
    document.documentElement.lang = "en";
    globalThis.Spicetify = {
      Locale: locale !== "pt-BR" ? { getLocale: () => locale } : undefined,
      Menu: locale === "en-GB" ? {
        Item: class {
          register() { throw new Error("Profile menu unavailable"); }
        },
      } : undefined,
      Player: {
        data: {
          item: track,
          isPaused: false,
          nextItems: [{ ...track, uri: "spotify:track:auranext", name: "Próxima faixa" }],
        },
        addEventListener() {},
        removeEventListener() {},
        getProgress: () => 12_000,
        getDuration: () => 180_000,
        getVolume: () => 0.7,
        getShuffle: () => false,
        getRepeat: () => 0,
        getHeart: () => false,
        getMute: () => false,
        formatTime: (ms) => Math.floor(ms / 60_000) + ":00",
      },
      Platform: { Session: { locale: "pt-BR" }, History: { location: { pathname: "/" }, listen: () => () => {} } },
      LocalStorage: {
        get: (key) => preferences.get(key),
        set: (key, value) => preferences.set(key, value),
      },
    };
  }, { artwork: albumArt, locale, savedSettings });
  await page.addScriptTag({ content: bundle });

  await page.locator("#aura-immersive").waitFor({ state: "attached" });
  await page.locator(".aura-native-background").waitFor({ state: "attached" });
  return { page, errors };
}

async function exerciseBundle(t, locale, labels) {
  const { page, errors } = await prepareBundle(t, locale);
  assert.equal(await page.locator("html[data-aura-native]").count(), 0);
  await page.locator("#main").evaluate((main, expandLibrary) => {
    main.innerHTML = '<div class="Root__top-container"><header class="Root__globalNav"></header>' +
      '<aside id="Desktop_LeftSidebar_Id" class="Root__nav-bar"><div class="main-yourLibraryX-library">' +
      '<button type="button" data-testid="expand-library" aria-expanded="false"></button></div></aside>' +
      '<article class="Root__main-view"></article>' +
      '<aside class="Root__right-sidebar"></aside><footer class="Root__now-playing-bar"></footer></div>';
    const toggle = main.querySelector('[data-testid="expand-library"]');
    toggle.setAttribute("aria-label", expandLibrary);
    toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", "true"));
  }, labels.expandLibrary);
  await page.locator("html[data-aura-native]").waitFor();
  await page.locator('[data-testid="expand-library"][aria-expanded="true"]').waitFor({ state: "attached" });
  await page.locator(".aura-native-background img:not([hidden])").waitFor();
  assert.equal(await page.locator(".aura-native-background img").getAttribute("src"), albumArt);

  await page.keyboard.press("Control+Alt+KeyA");
  const immersive = page.locator("#aura-immersive[open]");
  await immersive.waitFor();
  assert.equal(await immersive.getAttribute("lang"), labels.lang);
  assert.equal(await page.locator('[data-aura="title"]').textContent(), "Faixa de teste");
  await page.getByRole("heading", { name: labels.upNext, exact: true }).waitFor();
  await page.getByText(labels.playing, { exact: true }).waitFor();
  await page.getByText("Próxima faixa", { exact: true }).waitFor();
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.getByText("Linha de teste", { exact: true }).waitFor();
  await page.getByText(labels.lineSynced, { exact: true }).waitFor();

  await page.getByRole("button", { name: labels.settings, exact: true }).click();
  await page.getByRole("heading", { name: labels.settings, exact: true }).waitFor();
  await page.getByRole("button", { name: labels.chooseImage, exact: true }).waitFor();
  await page.locator('#aura-immersive input[type="file"]').setInputFiles({
    name: "fundo.png",
    mimeType: "image/png",
    buffer: wallpaper,
  });
  const localBackdrop = '.aura-native-background img[src^="data:image/jpeg;base64,"]';
  await page.locator(localBackdrop).waitFor({ state: "attached" });
  await page.setViewportSize({ width: 950, height: 720 });
  await page.locator("html[data-aura-native][data-aura-native-compact]").waitFor();
  await page.locator(localBackdrop + ':not([hidden])').waitFor();
  assert.equal(await page.locator(".Root__nav-bar").evaluate((panel) => getComputedStyle(panel).transform), "none");
  assert.equal(await page.locator('select option[value="desktop"]').count(), 0);
  await page.getByText(labels.localImage, { exact: true }).waitFor();
  await page.getByRole("button", { name: labels.useAlbumCover, exact: true }).click();
  await page.locator('.aura-native-background img[src^="https:"]').waitFor({ state: "attached" });

  const floatingPanels = page.locator('[data-aura="nativeLayout"]');
  await floatingPanels.uncheck();
  await page.locator("html[data-aura-native]").waitFor({ state: "detached" });
  await floatingPanels.check();
  await page.locator("html[data-aura-native][data-aura-native-compact]").waitFor();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.locator("#aura-immersive[open]").waitFor({ state: "detached" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("html[data-aura-native]:not([data-aura-native-compact])").waitFor();
  assert.deepEqual(errors, []);
}

const desktopGrid = `
  .desktop-shell {
    --above-everything-grid-area-z-index: 7;
    display: grid;
    grid-template: "global-nav global-nav global-nav" 64px
      "left-sidebar main-view right-sidebar" minmax(0, 1fr)
      "now-playing-bar now-playing-bar now-playing-bar" 84px / 195px 1fr 195px;
    height: 800px;
    background: black;
  }
  #global-nav-bar { grid-area: global-nav; position: relative; display: flex; align-items: center; }
  #Desktop_LeftSidebar_Id { grid-area: left-sidebar; }
  #main-view { grid-area: main-view; position: relative; z-index: 5; }
  .desktop-details { grid-area: right-sidebar; }
  .desktop-dock { grid-area: now-playing-bar; }
`;

test("o layout desktop encontra e estiliza os painéis sem as classes do Spicetify", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.addStyleTag({ content: desktopGrid });
  await page.locator("#main").evaluate((main) => {
    main.innerHTML = `<div class="desktop-shell">
      <header id="global-nav-bar"></header>
      <aside id="Desktop_LeftSidebar_Id"></aside>
      <article id="main-view">Home</article>
      <footer class="desktop-dock"></footer>
    </div>`;
  });
  await page.locator(".aura-native-background img:not([hidden])").waitFor({ timeout: 4_000 });
  assert.equal(await page.locator(".desktop-shell").evaluate((panel) => getComputedStyle(panel).backgroundColor), "rgba(0, 0, 0, 0)");
  assert.equal(await page.locator("#global-nav-bar").evaluate((panel) => getComputedStyle(panel).borderRadius), "999px");
  assert.notEqual(await page.locator("#Desktop_LeftSidebar_Id").evaluate((panel) => getComputedStyle(panel).transform), "none");
  assert.equal(await page.locator("#main-view").evaluate((panel) => getComputedStyle(panel).borderRadius), "25px");
  assert.equal(await page.locator(".desktop-dock").evaluate((panel) => getComputedStyle(panel).borderRadius), "25px");

  await page.locator(".desktop-shell").evaluate((shell) => {
    shell.insertAdjacentHTML("beforeend", '<aside class="desktop-details">Now playing</aside>');
  });
  const details = page.locator(".desktop-details");
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".desktop-details")).borderRadius === "22px");
  assert.notEqual(await details.evaluate((panel) => getComputedStyle(panel).transform), "none");

  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const floatingPanels = page.locator('[data-aura="nativeLayout"]');
  await floatingPanels.uncheck();
  await page.locator("html[data-aura-native]").waitFor({ state: "detached" });
  assert.equal(await page.locator("#main-view").evaluate((panel) => getComputedStyle(panel).borderRadius), "0px");
  await floatingPanels.check();
  await page.locator("html[data-aura-native]").waitFor();
  assert.equal(await page.locator("#main-view").evaluate((panel) => getComputedStyle(panel).borderRadius), "25px");
  const transparency = page.getByRole("slider", { name: "Panel transparency" });
  assert.equal(await transparency.inputValue(), "0");
  await transparency.evaluate((slider) => {
    slider.value = "100";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const mainView = page.locator("#main-view");
  const surface = (panel) => getComputedStyle(panel).backgroundColor;
  assert.match(await mainView.evaluate(surface), /, 0\.17\)$/);
  assert.equal(await page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")).panelTransparency), 0);
  await transparency.press("Home");
  await transparency.press("End");
  await page.locator("html[data-aura-native][data-aura-clear-glass]").waitFor();
  const scene = page.locator("#aura-scene");
  assert.match(await mainView.evaluate(surface), /, 0\.17\)$/);
  assert.match(await scene.evaluate(surface), /, 0\.17\)$/);
  assert.equal(await page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")).panelTransparency), 100);
  await transparency.press("Home");
  await page.locator("html[data-aura-clear-glass]").waitFor({ state: "detached" });
  assert.match(await mainView.evaluate(surface), /, 0\.9\)$/);
  assert.deepEqual(errors, []);
});

test("as páginas nativas deixam o vidro aparecer atrás das capas e das faixas", { timeout: 20_000 }, async (t) => {
  const cachedTheme = "#aura-immersive { --aura-theme: 1; }";
  const { page, errors } = await prepareBundle(t, "en-GB", { panelTransparency: 100 }, cachedTheme);
  assert.equal(await page.locator("style.marketplaceUserCSS").textContent(), stylesheet);
  await page.addStyleTag({ content: desktopGrid + `
    .main-entityHeader-backgroundColor::after, #Desktop_PanelContainer_Id::before {
      content: ""; background-color: black;
    }
    .main-nowPlayingView-section { background-color: var(--section-background-base); }
    .main-connectBar-connected.encore-bright-accent-set { --text-base: #201920; --essential-base: #201920; }
    .main-connectBar-textButton span { color: var(--text-base); }
    .main-connectBar-connected svg { fill: var(--essential-base); }
  ` });
  await page.locator("#main").evaluate((main, cover) => {
    main.innerHTML = `<div class="desktop-shell">
      <header id="global-nav-bar"></header>
      <article id="main-view">
        <div class="main-home-homeHeader" style="background-color: teal"></div>
        <div class="before-scroll-node">
          <div data-testid="overscroll-background" style="background-color: maroon"></div>
          <div id="radio-hero">
            <div data-testid="background-image" style="background-image: url(${cover})"></div>
            <div style="background: linear-gradient(maroon, black)"></div>
          </div>
        </div>
        <section data-testid="playlist-page" style="background: navy">
          <div class="main-entityHeader-backgroundColor" style="background: linear-gradient(blue, navy)"></div>
          <img src="${cover}" width="64" height="64" alt="Playlist cover">
          <h1>Liked Songs</h1>
          <div class="playlist-playlist-playlistContent" style="background: black">
            <div class="playlist-playlist-actionBarBackground-background" style="background: linear-gradient(blue, black)"></div>
            <div class="main-trackList-trackListHeader" style="background: black">Title</div>
            <button>Play</button>
          </div>
        </section>
      </article>
      <aside class="desktop-details">
        <aside id="Desktop_PanelContainer_Id" style="background: black">
          <div data-npv-root style="background: black">
            <div id="lyrics-npv-section" class="main-nowPlayingView-section" style="--section-background-base: navy">Lyrics preview</div>
          </div>
        </aside>
      </aside>
      <footer class="desktop-dock">
        <div class="main-connectBar-connectBar main-connectBar-connected encore-bright-accent-set">
          <svg viewBox="0 0 8 8" width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="3"></circle></svg>
          <button class="main-connectBar-textButton"><span>Playing on Phone</span></button>
        </div>
      </footer>
    </div>`;
  }, albumArt);
  await page.locator("html[data-aura-native]").waitFor();
  for (const selector of [
    ".main-home-homeHeader", "[data-testid='playlist-page']", ".main-entityHeader-backgroundColor",
    ".playlist-playlist-playlistContent", ".playlist-playlist-actionBarBackground-background",
    "#Desktop_PanelContainer_Id", "[data-npv-root]", "[data-testid='overscroll-background']",
  ]) {
    const surface = await page.locator(selector).evaluate((node) => {
      const { backgroundColor, backgroundImage } = getComputedStyle(node);
      return [backgroundColor, backgroundImage];
    });
    assert.deepEqual(surface, ["rgba(0, 0, 0, 0)", "none"], selector);
  }
  assert.equal(await page.locator(".main-entityHeader-backgroundColor").evaluate((node) =>
    getComputedStyle(node, "::after").backgroundColor), "rgba(0, 0, 0, 0)");
  assert.equal(await page.locator("#Desktop_PanelContainer_Id").evaluate((node) =>
    getComputedStyle(node, "::before").backgroundColor), "rgba(0, 0, 0, 0)");
  assert.match(await page.locator("#lyrics-npv-section").evaluate((node) => getComputedStyle(node).backgroundColor), /, 0\.17\)$/);
  assert.equal(await page.locator("#radio-hero").evaluate((node) => getComputedStyle(node).display), "none");
  const deviceBar = page.locator(".main-connectBar-connected");
  assert.equal(await deviceBar.evaluate((node) => getComputedStyle(node).backgroundColor), "rgba(24, 19, 29, 0.88)");
  assert.equal(await deviceBar.locator("svg").evaluate((node) => getComputedStyle(node).fill), "rgb(255, 247, 239)");
  const deviceButton = page.getByRole("button", { name: "Playing on Phone" });
  assert.equal(await deviceButton.locator("span").evaluate((node) => getComputedStyle(node).color), "rgb(255, 247, 239)");
  await deviceButton.click();
  await page.getByRole("heading", { name: "Liked Songs" }).waitFor();
  await page.getByRole("img", { name: "Playlist cover" }).evaluate((img) => img.decode());
  await page.getByRole("button", { name: "Play", exact: true }).click();

  await page.locator('[data-testid="playlist-page"]').evaluate((node) => { node.dataset.testid = "album-page"; });
  assert.equal(await page.locator('[data-testid="album-page"]').evaluate((node) => getComputedStyle(node).backgroundColor), "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('[data-aura="nativeLayout"]').uncheck();
  await page.locator("html[data-aura-native]").waitFor({ state: "detached" });
  assert.equal(await page.locator('[data-testid="album-page"]').evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(0, 0, 128)");
  assert.deepEqual(errors, []);
});

test("a busca nativa recebe cliques sobre o painel central", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { panelTransparency: 100 });
  await page.addStyleTag({ content: desktopGrid + `
    .search-field { position: relative; z-index: 0; width: 300px; margin-inline: auto; }
    .search-field input { width: 100%; height: 38px; }
    #search-dropdown { position: absolute; z-index: 7; width: 100%; padding: 16px; background: #333; }
    #search-dropdown button { display: block; width: 100%; height: 48px; }
  ` });
  await page.locator("#main").evaluate((main) => {
    main.innerHTML = `<div class="desktop-shell Root__top-container">
      <header id="global-nav-bar" class="Root__globalNav">
        <div class="main-globalNav-searchSection">
          <div class="main-globalNav-searchContainer">
            <div class="search-field">
              <input type="search" role="combobox" data-top-bar-search aria-label="Search Spotify"
                aria-controls="search-dropdown" aria-expanded="false">
              <div id="search-dropdown" role="listbox" hidden>
                <button role="option">Wildflower</button>
              </div>
            </div>
          </div>
        </div>
      </header>
      <article id="main-view" class="Root__main-view">Home</article>
    </div>`;
    const input = main.querySelector("input");
    const suggestions = main.querySelector("#search-dropdown");
    input.addEventListener("input", () => {
      suggestions.hidden = !input.value;
      input.setAttribute("aria-expanded", String(!suggestions.hidden));
    });
    suggestions.addEventListener("click", (event) => {
      input.value = event.target.textContent;
      input.setAttribute("aria-expanded", "false");
      suggestions.hidden = true;
    });
  });
  await page.locator("html[data-aura-native][data-aura-clear-glass]").waitFor();
  const input = page.getByRole("combobox", { name: "Search Spotify" });
  await input.fill("wild");
  const result = page.getByRole("option", { name: "Wildflower" });
  const row = await result.boundingBox();
  const center = await page.locator("#main-view").boundingBox();
  assert.ok(row.y + row.height / 2 > center.y);
  assert.equal(await result.evaluate((item) => {
    const { x, y, width, height } = item.getBoundingClientRect();
    return item.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  }), true);
  await result.click();
  assert.equal(await input.inputValue(), "Wildflower");
  assert.equal(await input.getAttribute("aria-expanded"), "false");
  await result.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
});

test("a fila imersiva toca a ocorrência escolhida e mantém a sequência do Spotify", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.evaluate(() => {
    const player = Spicetify.Player;
    const uri = "spotify:track:queued";
    const queue = {
      queued: [
        { ...player.data.item, uri, uid: "queue-1", name: "Primeira cópia" },
        { ...player.data.item, uri, uid: "queue-2", name: "Segunda cópia" },
      ],
      nextUp: [{ ...player.data.item, uri: "spotify:track:upnext", name: "Depois da fila" }],
    };
    player.origin = {
      getQueue: () => queue,
      skipToNext(selected) {
        globalThis.queueSelection = selected;
        const next = queue.queued.findIndex((item) => item.uri === selected.uri && item.uid === selected.uid);
        player.data.item = queue.queued[next];
        queue.queued.splice(0, next + 1);
      },
    };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: /Segunda cópia/ }).press("Enter");
  assert.deepEqual(await page.evaluate(() => globalThis.queueSelection), { uri: "spotify:track:queued", uid: "queue-2" });
  assert.equal(await page.locator('[data-aura="title"]').textContent(), "Segunda cópia");
  await page.getByRole("button", { name: /Depois da fila/ }).waitFor();
  assert.deepEqual(errors, []);
});

test("a letra imersiva segue a posição do Spotify e guarda o ajuste por faixa", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  const uri = "spotify:track:0123456789ABCDEFGHIJKL";
  await page.evaluate((uri) => {
    const player = Spicetify.Player;
    Object.assign(player.data, { item: { ...player.data.item, uri }, isPaused: true, positionAsOfTimestamp: 1950 });
    Spicetify.CosmosAsync = { get: async () => ({ lyrics: { syncType: "LINE_SYNCED", lines: [
      { words: "Primeira linha", startTimeMs: "2000" },
      { words: "Segunda linha", startTimeMs: "4000" },
    ] } }) };
  }, uri);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.getByRole("link", { name: "Spotify", exact: true }).waitFor();
  const highlighted = page.locator('.aura-lyric-line[aria-current="true"]');
  assert.equal(await highlighted.count(), 0);

  await page.getByRole("button", { name: "Show lyrics 0.1 s earlier" }).click();
  assert.equal(await highlighted.textContent(), "Primeira linha");
  const savedTiming = () => page.evaluate((uri) => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")).lyricsTrackOffsets[uri], uri);
  assert.equal(await savedTiming(), -100);
  await page.getByRole("button", { name: "Restore the default delay" }).click();
  assert.equal(await savedTiming(), undefined);
  assert.equal(await highlighted.count(), 0);

  await page.evaluate(() => { Spicetify.Player.data.positionAsOfTimestamp = 4100; });
  await highlighted.filter({ hasText: "Segunda linha" }).waitFor();
  assert.deepEqual(errors, []);
});

test("os painéis, o modo imersivo e os ajustes usam o português da sessão do Spotify", { timeout: 40_000 }, (t) => {
  return exerciseBundle(t, "pt-BR", {
    lang: "pt-BR", upNext: "A seguir", playing: "Em reprodução", lineSynced: "Por linha",
    settings: "Ajustes", chooseImage: "Escolher imagem", useAlbumCover: "Usar capa do álbum",
    localImage: "Imagem local em uso", expandLibrary: "Abrir Sua Biblioteca",
  });
});

test("o idioma inglês do Spotify prevalece nos painéis, nos ajustes e nos estados do player", { timeout: 40_000 }, (t) => {
  return exerciseBundle(t, "en-GB", {
    lang: "en", upNext: "Up next", playing: "Playing", lineSynced: "Line synced",
    settings: "Settings", chooseImage: "Choose image", useAlbumCover: "Use album cover",
    localImage: "Using a local image", expandLibrary: "Open Your Library",
  });
});

test("o idioma turco do Spotify prevalece nos painéis, nos ajustes e nos estados do player", { timeout: 40_000 }, (t) => {
  return exerciseBundle(t, "tr", {
    lang: "tr-TR", upNext: "Sıradakiler", playing: "Çalıyor", lineSynced: "Satır satır eşzamanlı",
    settings: "Ayarlar", chooseImage: "Görsel seç", useAlbumCover: "Albüm kapağını kullan",
    localImage: "Yerel görsel kullanılıyor", expandLibrary: "Kitaplığın'ı aç",
  });
});
