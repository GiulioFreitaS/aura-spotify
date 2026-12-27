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
  assert.equal(manifest.name, "AURA After Hours");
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

async function prepareBundle(t, locale, savedSettings = {}, marketplaceCss, setup) {
  const browser = await chromium.launch({ executablePath: process.env.AURA_TEST_CHROMIUM });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: savedSettings.reduceMotion === false ? "no-preference" : "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Keep CI offline. A failed font request must leave the title usable.
  await page.route("https://cdn.jsdelivr.net/npm/@fontsource/**", route => route.abort());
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
    const events = new EventTarget();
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
        addEventListener: events.addEventListener.bind(events),
        removeEventListener: events.removeEventListener.bind(events),
        dispatchEvent: events.dispatchEvent.bind(events),
        getProgress: () => 12_000,
        getDuration: () => 180_000,
        getVolume: () => 0.7,
        getShuffle: () => false,
        getRepeat: () => 0,
        getHeart: () => false,
        getMute: () => false,
        formatTime: (ms) => Math.floor(ms / 60_000) + ":00",
      },
      Platform: { Session: { locale: "pt-BR" }, History: {
        location: { pathname: "/" },
        listen(callback) { this.navigate = callback; return () => { delete this.navigate; }; },
      } },
      LocalStorage: {
        get: (key) => preferences.get(key),
        set: (key, value) => preferences.set(key, value),
      },
    };
  }, { artwork: albumArt, locale, savedSettings });
  if (setup) {
    for (const init of [setup].flat()) await page.evaluate(init);
  }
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
  const library = page.locator('[data-testid="expand-library"]');
  assert.equal(await library.getAttribute("aria-expanded"), "false");
  await library.click();
  assert.equal(await library.getAttribute("aria-expanded"), "true");
  assert.deepEqual(errors, []);
}

test("a inicialização deixa a biblioteca sob controle do usuário e permite clicar sem Esc", { timeout: 15_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.clock.install();
  await page.locator("#main").evaluate((main) => {
    main.innerHTML = `<div class="Root__top-container">
      <aside id="Desktop_LeftSidebar_Id"><div class="main-yourLibraryX-library">
        <button aria-label="Expand Your Library">Expand</button>
      </div></aside>
      <article id="main-view"><button>Home</button></article>
      <dialog>Library</dialog>
    </div>`;
    main.querySelector("aside button").onclick = () => main.querySelector("dialog").showModal();
    main.querySelector("article button").onclick = (event) => { event.target.textContent = "Ready"; };
  });
  await page.locator("html[data-aura-native]").waitFor();
  await page.clock.fastForward(2000);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.getByRole("button", { name: "Home" }).click();
  assert.equal(await page.locator("#main-view button").textContent(), "Ready");
  await page.getByRole("button", { name: "Expand Your Library" }).click();
  assert.equal(await page.locator("#main dialog").isVisible(), true);
  assert.deepEqual(errors, []);
});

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

async function launchDesktop(t, settings = {}, pauseClock = false) {
  const result = await prepareBundle(t, "en-GB", { reduceMotion: false, ...settings });
  const { page } = result;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  if (pauseClock) {
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
  }
  await page.addStyleTag({ content: desktopGrid });
  await page.locator("#main").evaluate((root) => {
    root.innerHTML = `<div class="desktop-shell">
      <header id="global-nav-bar"><span>Search</span></header>
      <aside id="Desktop_LeftSidebar_Id">Library</aside>
      <article id="main-view"><button class="main-card-cardContainer">Home</button>
        <button class="main-card-cardContainer">More</button></article>
      <footer class="desktop-dock">Player</footer>
    </div>`;
  });
  if (pauseClock) await page.clock.runFor(80);
  return result;
}

test("a abertura transforma a marca nos painéis reais uma única vez, inclusive com montagem tardia", { timeout: 18_000 }, async (t) => {
  const { page, errors } = await launchDesktop(t, {}, true);
  const layer = page.locator("svg.aura-startup");
  await layer.waitFor({ state: "attached", timeout: 2500 });
  assert.equal(await layer.locator("g").count(), 5);
  assert.equal(await layer.getAttribute("aria-hidden"), "true");
  assert.equal(await page.locator("html[data-aura-startup-hold]").count(), 1);
  await page.locator(".desktop-shell").evaluate(shell => {
    shell.insertAdjacentHTML("beforeend", '<aside class="desktop-details">Now playing</aside>');
  });
  await page.clock.runFor(80);
  await page.locator('[data-aura-panel="right"]').waitFor({ state: "attached" });
  await page.clock.runFor(1900);
  const width = await layer.evaluate(svg => svg.getBBox().width / innerWidth);
  assert.ok(Math.abs(width - .53) < .02);
  await page.clock.runFor(2360);
  const state = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("#main-view button")];
    const delays = cards.map(card => card.getAnimations()[0].effect.getTiming().delay);
    const panels = ["main", "left", "right", "top", "dock"];
    const groups = document.querySelectorAll("svg.aura-startup > g");
    return { staggered: delays[1] > delays[0], aligned: panels.every((key, i) => {
      const panel = document.querySelector(`[data-aura-panel="${key}"]`).getBoundingClientRect();
      const box = groups[i].getBoundingClientRect();
      return Math.abs(box.x - panel.x) < 18 && Math.abs(box.y - panel.y) < 18;
    }) };
  });
  assert.deepEqual(state, { staggered: true, aligned: true });
  await page.clock.runFor(1700);
  await page.locator(".aura-startup-shade").waitFor({ state: "detached", timeout: 1000 });
  await page.locator("#main-view").evaluate(node => node.replaceWith(node.cloneNode(true)));
  await page.clock.runFor(80);
  await page.locator('[data-aura-panel="main"]').waitFor();
  assert.equal(await layer.count(), 0);
  assert.equal(await page.locator("#main-view").evaluate(node => getComputedStyle(node).opacity), "1");
  assert.deepEqual(errors, []);
});

test("a abertura aguarda o player e não salta para o fim após travar durante a transição", { timeout: 18_000 }, async (t) => {
  const { page, errors } = await launchDesktop(t, {}, true);
  const dock = page.locator(".desktop-dock");
  await dock.evaluate(node => node.replaceChildren(document.createElement("div")));
  // Only the dock should be pending when the synthetic clock advances.
  await page.locator(".aura-native-background img").evaluate(image => image.decode());
  const mark = page.locator(".aura-startup");
  const geometry = () => mark.evaluate(svg => [...svg.querySelectorAll("g")].map(node => getComputedStyle(node).transform));
  await page.clock.runFor(1700);
  const logo = await geometry();
  await page.clock.runFor(2600);
  assert.deepEqual(await geometry(), logo);
  await dock.evaluate(node => node.textContent = "Player");
  await page.clock.runFor(140);
  assert.deepEqual(await geometry(), logo);
  await page.clock.runFor(1120);
  assert.notDeepEqual(await geometry(), logo);
  assert.equal(await mark.locator("g").count(), 5);
  await page.clock.runFor(960);
  const panel = page.locator("#main-view");
  // Playwright advances requestAnimationFrame, but not the compositor clock.
  const readTime = () => panel.evaluate(node => [node.getAnimations()[0].currentTime, document.timeline.currentTime]);
  const [before, clock] = await readTime();
  assert.ok(before > 2900 && before < 3420, `Panel timeline at ${before} ms`);
  await page.clock.fastForward(3200);
  const [after, clockAfter] = await readTime();
  assert.ok(after - before <= 40 + 32 + (clockAfter - clock));
  assert.ok(after < 3520);
  assert.equal(await mark.locator("g").count(), 5);
  await page.clock.runFor(2100);
  assert.equal(await mark.count(), 0);
  assert.equal(await panel.evaluate(node => getComputedStyle(node).opacity), "1");
  assert.deepEqual(errors, []);
});

test("a abertura libera uma biblioteca vazia sem exigir a lateral direita", { timeout: 15_000 }, async (t) => {
  const { page, errors } = await launchDesktop(t, {}, true);
  await page.locator("#Desktop_LeftSidebar_Id").evaluate(node => node.replaceChildren());
  await page.clock.runFor(4600);
  assert.equal(await page.locator("html[data-aura-startup-hold]").count(), 1);
  await page.clock.runFor(5600);
  assert.equal(await page.locator(".aura-startup, .aura-startup-shade, html[data-aura-startup-hold]").count(), 0);
  assert.deepEqual(errors, []);
});

test("a preferência do AURA abre com um fade curto mesmo sem redução no sistema", async (t) => {
  const { page, errors } = await launchDesktop(t, { reduceMotion: true });
  const duration = await page.waitForFunction(() =>
    document.querySelector(".aura-startup-shade")?.getAnimations()[0]?.effect.getTiming().duration,
  null, { timeout: 2000 });
  assert.equal(await duration.jsonValue(), 260);
  assert.equal(await page.locator(".aura-startup").count(), 0);
  await page.locator(".aura-startup-shade").waitFor({ state: "detached", timeout: 1000 });
  assert.deepEqual(errors, []);
});

test("o primeiro clique encerra a abertura sem perder a ação nem depender da lateral direita", async (t) => {
  const { page, errors } = await launchDesktop(t);
  await page.locator("svg.aura-startup").waitFor({ state: "attached", timeout: 2500 });
  const button = page.getByRole("button", { name: "Home", exact: true });
  await button.evaluate(node => node.onclick = () => node.textContent = "Ready");
  await button.click();
  assert.equal(await page.getByText("Ready", { exact: true }).count(), 1);
  assert.equal(await page.locator(".aura-startup-shade, .aura-startup").count(), 0);
  assert.equal(await page.locator("#main-view").evaluate(panel => panel.getAnimations().length), 0);
  assert.deepEqual(errors, []);
});

test("movimento reduzido durante a abertura remove as peças e restaura a interface", async (t) => {
  const { page, errors } = await launchDesktop(t);
  await page.locator("svg.aura-startup").waitFor({ state: "attached", timeout: 2500 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".aura-startup-shade").waitFor({ state: "detached", timeout: 1000 });
  assert.equal(await page.locator(".aura-startup").count(), 0);
  assert.equal(await page.locator("#main-view").evaluate(node => getComputedStyle(node).opacity), "1");
  assert.deepEqual(errors, []);
});

test("sem foco o AURA cancela a abertura, suspende o vinil e retoma a faixa atual", async (t) => {
  const { page, errors } = await launchDesktop(t, {}, true);
  const mark = page.locator("svg.aura-startup");
  assert.equal(await mark.count(), 1);
  const cover = page.locator(".aura-launch img");
  const spin = () => page.locator(".aura-launch-art").evaluate(node => getComputedStyle(node).animationPlayState);
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    const player = Spicetify.Player;
    player.data.item.metadata.image_url = "";
    player.dispatchEvent(new Event("songchange"));
    document.querySelector("#main-view").replaceWith(document.createElement("article"));
    document.querySelector("article").id = "main-view";
  });
  await page.clock.runFor(120);
  assert.equal(await mark.count(), 0);
  assert.equal(await spin(), "paused");
  assert.equal(await cover.getAttribute("src"), albumArt);
  assert.equal(await page.locator("#main-view").getAttribute("data-aura-panel"), null);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.clock.runFor(240);
  assert.equal(await mark.count(), 0);
  assert.equal(await spin(), "running");
  assert.equal(await cover.getAttribute("src"), null);
  assert.equal(await page.locator("#main-view").getAttribute("data-aura-panel"), "main");
  assert.deepEqual(errors, []);
});

test("travadas consecutivas preservam a transformação das cinco peças e a navegação", async (t) => {
  const { page, errors } = await launchDesktop(t, {}, true);
  const lite = page.locator("html[data-aura-lite]");
  await page.clock.runFor(250);
  for (let i = 0; i < 4; i++) await page.clock.fastForward(120);
  assert.equal(await lite.count(), 1);
  const pieces = page.locator("svg.aura-startup > g");
  const transforms = () => pieces.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transform));
  const logo = await transforms();
  assert.equal(logo.length, 5);
  for (let i = 0; i < 23; i++) await page.clock.fastForward(120);
  const moving = await transforms();
  assert.equal(moving.length, 5);
  assert.ok(moving.every((matrix, i) => matrix !== logo[i]));
  assert.equal(await page.locator("html[data-aura-native-motion]").count(), 1);
  await page.clock.runFor(2800);
  assert.equal(await page.locator(".aura-startup-shade, svg.aura-startup, html[data-aura-startup-hold]").count(), 0);
  await page.clock.fastForward(2500);
  for (let i = 0; i < 5; i++) await page.clock.fastForward(110);
  assert.equal(await lite.count(), 1);
  await page.clock.fastForward(15000);
  await page.clock.runFor(300);
  assert.equal(await lite.count(), 0);
  assert.equal(await page.locator("html[data-aura-native-motion]").count(), 1);
  assert.deepEqual(errors, []);
});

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

test("os ajustes da barra e do perfil voltam ao Spotify e compartilham os valores com o imersivo", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { nativeLayout: false }, undefined, () => {
    Spicetify.Topbar = { Button: class {
      constructor(label, icon, action) {
        this.element = document.createElement("div");
        const button = document.createElement("button");
        button.setAttribute("aria-label", label);
        button.innerHTML = icon;
        button.onclick = () => action(this);
        this.element.append(button);
        document.body.append(this.element);
      }
      deregister() { this.element.remove(); }
    } };
    const profile = new Map();
    Spicetify.Menu = { Item: class {
      constructor(label, checked, action) { this.label = label; this.action = action; }
      register() { profile.set(this.label, this.action); }
      deregister() { profile.delete(this.label); }
    } };
    globalThis.profile = profile;
  });
  const button = page.getByRole("button", { name: "AURA After Hours · Settings" });
  const dialog = page.locator("#aura-immersive");
  const slider = page.getByRole("slider", { name: "Panel transparency" });
  await button.click();
  await page.getByRole("dialog", { name: "AURA After Hours · Settings" }).waitFor();
  assert.equal(await page.locator(".aura-shell").isVisible(), false);
  assert.equal(await page.locator(".aura-background").isVisible(), false);
  assert.equal(await dialog.evaluate((node) => getComputedStyle(node).backgroundColor), "rgba(0, 0, 0, 0)");
  await slider.press("End");
  assert.equal(await page.locator('[data-aura="queueTracks"] li').count(), 0);
  await page.keyboard.press("Escape");
  assert.equal(await dialog.isVisible(), false);
  assert.equal(await button.evaluate((node) => node === document.activeElement), true);
  await page.evaluate(() => profile.get("AURA After Hours · Settings")());
  assert.equal(await slider.inputValue(), "100");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  assert.equal(await dialog.isVisible(), false);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  assert.equal(await slider.inputValue(), "100");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".aura-shell").isVisible(), true);
  await page.keyboard.press("Escape");
  assert.equal(await dialog.isVisible(), false);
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

test("a ilha usa o espaço do Windows para o relógio e anima a busca sem deslocar o perfil", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.addStyleTag({ content: desktopGrid + `
    .main-globalNav-searchSection, .main-globalNav-searchContainer, .main-globalNav-contentRight { display: flex; }
    .main-globalNav-searchInputSection { width: 100%; }
    .searchInputCollapsed:not(.forceExpandSearchInput) .main-globalNav-searchInputContainer { width: 48px; }
    .main-globalNav-contentRight > div { width: 135px; }
  ` });
  await page.locator("#main").evaluate((main) => {
    main.innerHTML = `<div class="desktop-shell Root__top-container">
      <header id="global-nav-bar" class="searchInputCollapsed">
        <section class="main-globalNav-searchSection"><div class="main-globalNav-searchContainer">
          <div class="main-globalNav-searchInputSection">
            <form class="main-globalNav-searchInputContainer"><input data-top-bar-search></form>
          </div>
        </div></section>
        <div class="main-globalNav-contentRight"><button>Profile</button><div></div></div>
      </header><article id="main-view"></article>
    </div>`;
  });
  const clock = page.locator("#global-nav-bar .aura-nav-clock");
  await clock.waitFor();
  assert.match(await clock.innerText(), /^\d\d:\d\d$/);
  const profile = page.getByRole("button", { name: "Profile" });
  const before = await profile.boundingBox();
  const time = await clock.boundingBox();
  assert.ok(time.x > before.x + before.width);
  const form = page.locator(".main-globalNav-searchInputContainer");
  assert.equal((await form.boundingBox()).width, 48);
  const motion = await form.evaluate((node) => {
    node.closest("header").classList.add("forceExpandSearchInput");
    return node.getAnimations().find((item) => item.transitionProperty === "width")?.effect.getTiming().duration;
  });
  assert.equal(motion, 390);
  await form.evaluate((node) => Promise.all(node.getAnimations().map((item) => item.finished)));
  assert.ok((await form.boundingBox()).width > 220);
  assert.equal((await profile.boundingBox()).x, before.x);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await form.evaluate((node) => getComputedStyle(node).transitionDuration), "0s");
  await page.setViewportSize({ width: 960, height: 760 });
  await clock.waitFor({ state: "detached" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await clock.waitFor();
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('[data-aura="showClock"]').uncheck();
  await clock.waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
});

test("os botões da janela reaparecem no topo e ao sair do imersivo sem layout nativo", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { nativeLayout: false }, undefined, () => {
    Spicetify.Platform.operatingSystem = "Windows";
    globalThis.visibilityLog = [];
    Spicetify.Platform.NativeAPI = { setWindowButtonsVisibility: (value) => visibilityLog.push(value) };
  });
  await page.mouse.move(600, 410);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.waitForFunction(() => visibilityLog.at(-1) === false);
  await page.mouse.move(600, 62);
  await page.mouse.move(1400, 21);
  await page.mouse.move(1400, 80);
  await page.mouse.move(1400, 160);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => visibilityLog.at(-1) === true);
  assert.deepEqual(await page.evaluate(() => visibilityLog), [false, true, false, true]);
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

test("a transição de capas atende playlists e o movimento reduzido cancela os efeitos", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.locator("#main").evaluate((root, src) => {
    root.innerHTML = `<div class="Root__top-container">
      <main id="main-view"><div class="main-view-container__scroll-node-child">
        <a class="main-card-cardContainer" href="/playlist/0123456789ABCDEFGHIJKL">
          <img src="${src}" class="main-cardImage-image" width="80" height="80">
        </a>
      </div></main>
      <footer class="Root__now-playing-bar"><div class="main-trackInfo-container">Title</div></footer>
    </div>`;
  }, albumArt);
  await page.locator("html[data-aura-native-motion]").waitFor();
  const changes = await page.evaluate(async () => {
    const card = document.querySelector("a.main-card-cardContainer");
    const src = card.querySelector("img");
    await src.decode();
    card.addEventListener("click", (event) => event.preventDefault());
    card.click();
    const page = document.createElement("div");
    page.dataset.testid = "playlist-page";
    const cover = src.cloneNode();
    cover.className = "main-entityHeader-image";
    cover.width = cover.height = 180;
    page.append(cover);
    card.replaceWith(page);
    await cover.decode();
    const history = Spicetify.Platform.History;
    history.navigate({ pathname: card.getAttribute("href") }, "PUSH");
    await new Promise(requestAnimationFrame);
    const album = !!document.querySelector(".aura-motion-album");
    history.navigate({ pathname: "/collection" }, "POP");
    await new Promise(requestAnimationFrame);
    const back = page.getAnimations()[0]?.effect.getKeyframes()[0].translate;
    Spicetify.Player.data.item.uri = "spotify:track:other";
    Spicetify.Player.dispatchEvent(new Event("songchange"));
    return { album, back, dock: document.querySelector(".main-trackInfo-container").getAnimations().length };
  });
  assert.deepEqual(changes, { album: true, back: "-10px", dock: 1 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".aura-motion-ring").first().waitFor({ state: "detached" });
  await page.keyboard.press("Control+Alt+KeyA");
  assert.equal(await page.locator(".aura-record").evaluate((node) => node.getAnimations({ subtree: true }).length), 0);
  assert.deepEqual(errors, []);
});

test("a navegação acompanha a montagem tardia e ignora digitação na busca", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.locator("#main").evaluate(root => {
    root.innerHTML = '<div class="Root__top-container"><main id="main-view">' +
      '<div class="main-view-container__scroll-node-child"><section>Home</section></div></main></div>';
  });
  await page.locator("html[data-aura-native-motion]").waitFor();
  const result = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const history = Spicetify.Platform.History;
    const old = document.querySelector("#main-view section");
    history.navigate({ location: { pathname: "/collection" }, action: "PUSH" });
    await frame();
    const next = document.createElement("section");
    old.replaceWith(next);
    await frame();
    await frame();
    const opening = next.getAnimations()[0]?.effect.getKeyframes()[0].translate;
    history.navigate({ pathname: "/artist/test" }, "PUSH");
    history.navigate({ pathname: "/search" }, "POP");
    await frame();
    const back = next.getAnimations().map(animation => animation.effect.getKeyframes()[0].translate);
    history.navigate({ pathname: "/search/a" }, "PUSH");
    history.navigate({ pathname: "/search/au" }, "PUSH");
    await frame();
    return { opening, back, typing: next.getAnimations().length };
  });
  assert.deepEqual(result, { opening: "10px", back: ["-10px"], typing: 0 });
  assert.deepEqual(errors, []);
});

test("o destaque acompanha a aba imersiva e respeita a navegação compacta e o movimento reduzido", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.evaluate(() => {
    Spicetify.Platform.LibraryAPI = {
      getContents: () => ({ items: [{ name: "Mix", uri: "spotify:playlist:mix" }] }),
      getTracks: () => ({ items: [{ name: "Song", uri: "spotify:track:s" }] }),
    };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  const nav = page.locator(".aura-nav");
  await nav.locator('[data-aura="library"]').click();
  await page.locator(".aura-catalog-card").waitFor();
  const state = await nav.evaluate(async node => {
    const list = document.querySelector(".aura-catalog-list");
    const switchTo = async key => {
      node.querySelector('[data-aura="' + key + '"]').click();
      await Promise.resolve();
      return list.getAnimations().map(a => a.effect.getKeyframes()[0].translate);
    };
    const forward = await switchTo("favorites");
    const back = await switchTo("library");
    const highlight = getComputedStyle(node, "::before");
    return { forward, back, row: highlight.getPropertyValue("--row").trim(),
      duration: highlight.transitionDuration, height: parseFloat(highlight.height), button: node.firstElementChild.offsetHeight };
  });
  assert.deepEqual(state.forward, ["14px"]);
  assert.deepEqual(state.back, ["-14px"]);
  assert.equal(state.row, "2");
  assert.equal(state.duration, "0.34s");
  assert.ok(Math.abs(state.height - state.button) < 1);
  const highlight = () => nav.evaluate(node => getComputedStyle(node, "::before").content);
  await page.setViewportSize({ width: 650, height: 780 });
  assert.equal(await highlight(), "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(await highlight(), "none");
  assert.deepEqual(errors, []);
});

async function expectVinylRotation(page) {
  const disc = page.locator(".aura-record .aura-disc");
  const start = await disc.evaluate(node => getComputedStyle(node).transform);
  await page.waitForFunction(start => {
    const node = document.querySelector(".aura-record .aura-disc");
    const style = getComputedStyle(node);
    return node.getClientRects().length > 0 && style.animationPlayState === "running" &&
      style.transform !== "none" && style.transform !== start;
  }, start, { timeout: 2500 });
}

test("uma falha de leitura da navegação não desativa os painéis e a próxima página volta a animar", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, () => {
    const history = Spicetify.Platform.History;
    const listen = history.listen;
    history.listen = () => { throw Error("History unavailable"); };
    globalThis.restoreHistory = () => { history.listen = listen; };
    Spicetify.Player.getProgress = Spicetify.Player.formatTime = () => { throw Error("Player unavailable"); };
  });
  await page.locator("#main").evaluate(root => {
    root.innerHTML = '<div class="Root__top-container"><main id="main-view"><section role="main">Home</section></main></div>';
  });
  await page.locator("html[data-aura-native-motion]").waitFor({ timeout: 2500 });
  await page.evaluate(() => {
    restoreHistory();
    window.dispatchEvent(new Event("resize"));
  });
  await page.waitForFunction(() => typeof Spicetify.Platform.History.navigate === "function", undefined, { timeout: 2500 });
  assert.equal(await page.evaluate(async () => {
    Spicetify.Platform.History.navigate({ pathname: "/collection" }, "PUSH");
    await new Promise(requestAnimationFrame);
    return document.querySelector("#main-view").getAnimations({ subtree: true }).length > 0;
  }), true);
  await page.keyboard.press("Control+Alt+KeyA");
  await expectVinylRotation(page);
  assert.deepEqual(errors, []);
});

test("o imersivo abre mesmo se a fila e o progresso falharem e volta a sincronizar", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.evaluate(() => {
    const player = Spicetify.Player;
    const fail = () => { throw Error("Player reconnecting"); };
    delete player.data.nextItems;
    Object.defineProperty(Spicetify, "Queue", { get: fail, configurable: true });
    Object.assign(player, { getProgress: fail, getDuration: fail, getVolume: fail, getHeart: fail,
      getRepeat: fail, getShuffle: fail, getMute: fail, toggleHeart() {}, toggleRepeat() {}, toggleShuffle() {}, toggleMute() {} });
    Object.assign(player.data, { positionAsOfTimestamp: 12000, duration: 180000 });
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await expectVinylRotation(page);
  assert.equal(await page.locator('[data-aura="seek"]').inputValue(), "67");
  await page.evaluate(() => {
    const player = Spicetify.Player;
    delete Spicetify.Queue;
    delete player.data.positionAsOfTimestamp;
    player.data.nextItems = [{ uri: "spotify:track:next", name: "Faixa recuperada" }];
    Object.assign(player, { getVolume: () => .42, getProgress: () => 36000, getDuration: () => 180000 });
    player.dispatchEvent(new Event("songchange"));
  });
  await page.getByText("Faixa recuperada", { exact: true }).waitFor({ timeout: 2500 });
  assert.equal(await page.locator('[data-aura="seek"]').inputValue(), "200");
  assert.equal(await page.locator('[data-aura="volume"]').inputValue(), "42");
  assert.deepEqual(errors, []);
});

test("a letra preserva a posição durante falhas e acompanha o retorno do player", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  const active = page.locator('.aura-lyric-line[aria-current="true"]');
  await active.waitFor({ timeout: 3000 });
  await page.evaluate(() => {
    const player = Spicetify.Player;
    player.getDuration = player.getProgress = () => { throw Error("Offline"); };
    player.dispatchEvent(new Event("onplaypause"));
  });
  assert.equal(await active.textContent(), "Linha de teste");
  const seek = page.locator('[data-aura="seek"]');
  assert.equal(await seek.inputValue(), "67");
  await page.evaluate(() => {
    const player = Spicetify.Player;
    player.getProgress = () => 0;
    player.getDuration = () => 180000;
    player.dispatchEvent(new Event("onplaypause"));
  });
  assert.equal(await seek.inputValue(), "0");
  assert.equal(await active.count(), 0);
  assert.deepEqual(errors, []);
});

function incompleteLibrary() {
  const tracks = { items: [{ name: "Single", uri: "spotify:track:1" }] };
  Spicetify.Platform.LibraryAPI = {
    getContents: () => ({ items: [
      { uri: "spotify:album:a", name: "Album", artists: [null, { name: "Artista" }], images: [null, { width: 200, url: "https://i.scdn.co/image/aura-test-cover" }] },
      { uri: "spotify:playlist:b", name: "Playlist", images: [null] },
    ] }),
  };
  Spicetify.GraphQL = { Definitions: {}, Request: () => ({ data: { albumUnion: { tracks } } }) };
  Spicetify.Platform.PlaylistAPI = { getContents: () => tracks };
}

test("capas incompletas e falha na leitura do giro não bloqueiam abrir e voltar na biblioteca", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false }, undefined, incompleteLibrary);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="library"]').click();
  await page.locator(".aura-release-rotor").evaluate(node => {
    node.getAnimations = () => { throw Error("Timeline unavailable"); };
  });
  for (const kind of ["album", "playlist"]) {
    const card = page.locator('.aura-catalog-card[data-kind="' + kind + '"]');
    await card.click({ timeout: 2500 });
    await page.locator(".aura-catalog-track").waitFor({ timeout: 2500 });
    await page.locator('[data-aura="catalogBack"]').click();
    await card.waitFor({ timeout: 2500 });
  }
  assert.deepEqual(errors, []);
});

test("se a API de animações falhar, o AURA remove as cópias e mantém a navegação", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.evaluate(() => {
    Element.prototype.animate = () => { throw Error("Animation unavailable"); };
    Spicetify.Platform.LibraryAPI = { getContents: () => ({ items: [{ name: "Lista", uri: "spotify:playlist:x" }] }) };
    Spicetify.Platform.PlaylistAPI = { getContents: () => ({ items: [{ name: "Song", uri: "spotify:track:x" }] }) };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="library"]').click();
  await page.locator(".aura-catalog-card").click({ timeout: 2500 });
  await page.locator(".aura-catalog-track").waitFor({ timeout: 2500 });
  assert.equal(await page.locator(".aura-in-flight,.aura-motion-ring").count(), 0);
  assert.deepEqual(errors, []);
});

test("o vinil principal gira, para na pausa e no carregamento e retoma após trocar a faixa", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.keyboard.press("Control+Alt+KeyA");
  await expectVinylRotation(page);
  const update = change => page.evaluate(change => {
    const player = Spicetify.Player;
    Object.assign(player.data, change);
    player.dispatchEvent(new Event(change.item ? "songchange" : "onplaypause"));
  }, change);
  const disc = page.locator(".aura-record .aura-disc");
  for (const flag of ["isPaused", "isBuffering"]) {
    await update({ [flag]: true });
    assert.equal(await disc.evaluate(node => getComputedStyle(node).animationPlayState), "paused");
    await update({ [flag]: false });
    await expectVinylRotation(page);
  }
  await update({ item: { uri: "spotify:track:second", name: "Outra faixa" } });
  await expectVinylRotation(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await disc.evaluate(node => node.getAnimations().length), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expectVinylRotation(page);
  assert.deepEqual(errors, []);
});

test("o vinil principal usa os dados do Spicetify se o estado nativo falhar ou vier incompleto", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  await page.evaluate(() => {
    Spicetify.Platform.PlayerAPI = { getState() { throw Error("Player not ready"); } };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await expectVinylRotation(page);
  await page.evaluate(() => {
    Spicetify.Platform.PlayerAPI.getState = () => ({});
    Spicetify.Player.dispatchEvent(new Event("songchange"));
  });
  await expectVinylRotation(page);
  await page.evaluate(() => {
    Spicetify.Platform.PlayerAPI.getState = () => ({ item: null, isPaused: true });
    Spicetify.Player.dispatchEvent(new Event("songchange"));
  });
  assert.equal(await page.locator("#aura-immersive[data-playing]").count(), 0);
  assert.deepEqual(errors, []);
});

test("o vinil principal continua girando se a leitura do dispositivo do Cinema falhar", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, videoFixture);
  await page.evaluate(() => {
    Spicetify.Platform.ConnectDevicesAPI.getActiveDevice = () => { throw Error("Connect unavailable"); };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await expectVinylRotation(page);
  const button = page.locator('[data-aura="cinemaOpen"]');
  assert.equal(await button.isVisible(), false);
  await page.evaluate(() => {
    Spicetify.Platform.ConnectDevicesAPI.getActiveDevice = () => ({ isLocal: true });
    Spicetify.Player.dispatchEvent(new Event("onprogress"));
  });
  await button.waitFor({ timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => sent), []);
  assert.deepEqual(errors, []);
});

test("a entrada imersiva é gradual e o teclado só desenha o foco nos controles", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.keyboard.press("Control+Alt+KeyA");
  const title = page.locator("#aura-title");
  const duration = await page.locator(".aura-record").evaluate((node) =>
    node.getAnimations().some((a) => a.effect.getTiming().duration >= 750));
  assert.ok(duration);
  assert.equal(await page.locator('.aura-disc [data-aura="cover"]').getAttribute("src"), albumArt);
  assert.equal(await page.locator(".aura-disc").evaluate(node => getComputedStyle(node).animationPlayState), "running");
  await page.evaluate(() => {
    Spicetify.Player.data.isPaused = true;
    Spicetify.Player.dispatchEvent(new Event("onplaypause"));
  });
  assert.equal(await page.locator(".aura-disc").evaluate(node => getComputedStyle(node).animationPlayState), "paused");
  await page.keyboard.press("KeyK");
  assert.equal(await title.evaluate((node) => document.activeElement === node && getComputedStyle(node).outlineStyle === "none"), true);
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid");
  await page.keyboard.press("Escape");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Control+Alt+KeyA");
  assert.equal(await page.locator(".aura-record").evaluate((node) => node.getAnimations().length), 0);
  assert.deepEqual(errors, []);
});

test("tipografia carrega só a fonte escolhida e preserva prévia, tamanho e fallback", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { titleFont: "invalid", titleScale: 999 });
  const requests = [];
  await page.route("https://cdn.jsdelivr.net/npm/@fontsource/**", route => {
    requests.push(route.request().url());
    return route.abort();
  });
  const select = page.getByRole("combobox", { name: "Title font" });
  const size = page.getByRole("slider", { name: "Title size" });
  const preview = page.locator('[data-aura="titlePreview"]');
  const title = page.locator("#aura-title");
  const px = locator => locator.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  const open = () => page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.keyboard.press("Control+Alt+KeyA");
  await open();
  await page.getByText("Font unavailable. Using Georgia.").waitFor();
  assert.equal(await select.inputValue(), "Shrikhand");
  assert.equal(await select.locator("option").count(), 12);
  assert.equal(await select.locator("optgroup").count(), 5);
  assert.equal(await size.inputValue(), "100");
  assert.equal(await preview.textContent(), "Faixa de teste");
  assert.ok(requests.length && requests.every(url => url.includes("/shrikhand@")));
  const before = await px(title);
  const small = await px(preview);
  await select.selectOption("Georgia");
  await size.press("End");
  assert.ok(await px(preview) > small);
  await page.evaluate(() => {
    const p = Spicetify.Player;
    p.data.item = { ...p.data.item, name: "Magnolia", uri: "spotify:track:magnolia" };
    p.dispatchEvent(new Event("songchange"));
  });
  assert.equal(await preview.textContent(), "Magnolia");
  await page.keyboard.press("Escape");
  await page.waitForFunction(previous => parseFloat(getComputedStyle(document.querySelector("#aura-title")).fontSize) > previous, before);
  const prefs = await page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")));
  assert.equal(prefs.titleFont, "Georgia");
  assert.equal(prefs.titleScale, 130);
  await open();
  await select.selectOption("Outfit");
  await page.getByText("Font unavailable. Using Georgia.").waitFor();
  assert.ok(requests.at(-1).includes("/outfit@"));
  await page.locator('[data-aura="resetVisual"]').click();
  assert.equal(await select.inputValue(), "Shrikhand");
  assert.equal(await size.inputValue(), "100");
  assert.deepEqual(errors, []);
});

test("o título do vinil ajusta palavras longas ao painel e recupera a fonte para nomes curtos", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.setViewportSize({ width: 1920, height: 1028 });
  const changeTitle = (name) => page.evaluate((name) => {
    const p = Spicetify.Player;
    p.data.item = { ...p.data.item, name, uri: p.data.item.uri + "x" };
    p.dispatchEvent(new Event("songchange"));
  }, name);
  await changeTitle("Cowboys and Angels - Remastered");
  await page.keyboard.press("Control+Alt+KeyA");
  const title = page.locator("#aura-title");
  const measure = () => title.evaluate(async (node) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const range = document.createRange();
    range.selectNodeContents(node);
    range.setStart(node.firstChild, node.textContent.indexOf("Remastered"));
    return {
      size: parseFloat(getComputedStyle(node).fontSize),
      lines: Math.round(node.offsetHeight / parseFloat(getComputedStyle(node).lineHeight)),
      fits: node.clientWidth >= node.scrollWidth && range.getClientRects().length === 1,
    };
  });
  const wide = await measure();
  assert.equal(wide.fits, true);
  assert.equal(wide.lines, 2);
  await page.setViewportSize({ width: 1310, height: 820 });
  await page.waitForFunction((size) => parseFloat(getComputedStyle(document.querySelector("#aura-title")).fontSize) < size, wide.size);
  const narrow = await measure();
  assert.ok(narrow.fits && narrow.size < wide.size);
  await changeTitle("Luz");
  await page.waitForFunction((size) => parseFloat(getComputedStyle(document.querySelector("#aura-title")).fontSize) > size, narrow.size);
  assert.deepEqual(errors, []);
});

function videoFixture() {
  const { Player, Platform } = Spicetify;
  const track = Player.data.item;
  document.getElementById("main").innerHTML =
    '<div class="VideoPlayer__container"><video muted></video></div>';
  Object.defineProperty(document.querySelector("video"), "readyState", { value: 1, configurable: true });
  Platform.ConnectAPI = {};
  Platform.ConnectDevicesAPI = { getActiveDevice: () => ({ isLocal: !globalThis.remote }) };
  const video = { ...track, uri: "spotify:track:video", mediaType: "video",
    metadata: { ...track.metadata, "save_track.uri": track.uri } };
  globalThis.sent = [];
  globalThis.updatePlayer = (item, signals, blocked = {}) => {
    Object.assign(Player.data, { item, signals, restrictions: { disallowSignals: blocked } });
    Player.dispatchEvent(new Event("songchange"));
  };
  Platform.PlayerAPI = {
    getState: () => Player.data,
    sendSignal(action) {
      sent.push(action);
      if (action === "switch-to-video") updatePlayer(video, ["switch-to-audio"]);
      else updatePlayer(track, ["switch-to-video"]);
    },
  };
  updatePlayer(track, ["switch-to-video"]);
}

test("a introdução usa o relógio do vídeo, guarda o primeiro verso e preserva o ajuste do áudio", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", {
    lyricsTrackOffsets: { "spotify:track:auratest": -300 },
  }, undefined, videoFixture);
  await page.evaluate(() => {
    const media = document.querySelector("video");
    Object.defineProperties(media, { readyState: { value: 4 }, currentTime: { value: 24.5, writable: true } });
    Spicetify.Player.data.isPaused = true;
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Cinema mode" }).click();
  const sync = page.getByRole("button", { name: "First line now" });
  await sync.click();
  const saved = () => page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")).lyricsTrackOffsets);
  assert.deepEqual(await saved(), { "spotify:track:auratest": -300, "video:spotify:track:video": 23_500 });
  const current = page.locator('.aura-lyric-line[aria-current="true"]');
  assert.equal(await current.count(), 1);
  await page.evaluate(() => {
    document.querySelector("video").currentTime = 23;
    Spicetify.Player.dispatchEvent(new Event("onprogress"));
  });
  assert.equal(await current.count(), 0);
  await page.keyboard.press("Escape");
  await page.locator('[data-aura="lyricsButton"]').click();
  assert.equal(await sync.count(), 0);
  assert.equal(await page.locator('[data-aura="trackOffsetValue"]').textContent(), "-0.3 s");
  await page.getByRole("button", { name: "Cinema mode" }).click();
  await sync.waitFor();
  assert.equal(await page.locator('[data-aura="trackOffsetValue"]').textContent(), "+23.5 s");
  await page.getByRole("button", { name: "Restore the default delay" }).click();
  assert.deepEqual(await saved(), { "spotify:track:auratest": -300 });
  assert.deepEqual(errors, []);
});

test("cinema detecta o envio de sinais se a API ficar pronta depois do AURA", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR");
  await page.keyboard.press("Control+Alt+KeyA");
  const button = page.locator('[data-aura="cinemaOpen"]');
  assert.equal(await button.isVisible(), false);
  await page.evaluate(() => { globalThis.remote = true; });
  await page.evaluate(videoFixture);
  assert.equal(await button.isVisible(), false);
  await page.evaluate(() => {
    globalThis.remote = false;
    updatePlayer(Spicetify.Player.data.item, ["switch-to-video"]);
  });
  await button.waitFor({ timeout: 2500 });
  await button.click();
  await page.locator("[data-aura-video]:popover-open").waitFor({ timeout: 2500 });
  await page.keyboard.press("Escape");
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video", "switch-to-audio"]);
  assert.deepEqual(errors, []);
});

test("cinema aceita sendSignal da origem quando a API da plataforma só lê o estado", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", {}, undefined, [videoFixture, () => {
    Spicetify.Player.origin = Spicetify.Platform.PlayerAPI;
    Spicetify.Platform.PlayerAPI = { getState: Spicetify.Player.origin.getState };
  }]);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="cinemaOpen"]').click({ timeout: 2500 });
  await page.locator("[data-aura-video]:popover-open").waitFor({ timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  assert.deepEqual(errors, []);
});

test("cinema não fecha ao receber uma atualização sem sinais durante o carregamento", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, videoFixture);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.evaluate(() => { globalThis.media = document.querySelector("video"); media.remove(); });
  await page.locator('[data-aura="cinemaOpen"]').click();
  await page.evaluate(() => {
    const item = Spicetify.Player.data.item;
    updatePlayer(item, []);
    document.querySelector(".VideoPlayer__container").append(media);
    updatePlayer(item, ["switch-to-audio"]);
  });
  await page.locator("[data-aura-video]:popover-open").waitFor({ timeout: 2500 });
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  assert.deepEqual(errors, []);
});

test("cinema respeita bloqueios e o prazo original mesmo se os sinais sumirem", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, videoFixture);
  await page.clock.install();
  await page.keyboard.press("Control+Alt+KeyA");
  await page.evaluate(() => { document.querySelector("video").remove(); });
  await page.locator('[data-aura="cinemaOpen"]').click();
  await page.evaluate(() => updatePlayer(Spicetify.Player.data.item, [], {
    "switch-to-video": { reasons: ["not_supported_by_device"] },
  }));
  assert.equal(await page.locator(".aura-hero").isVisible(), true);
  await page.evaluate(() => updatePlayer(Spicetify.Player.data.item, ["switch-to-audio"]));
  await page.locator('[data-aura="cinemaOpen"]').click();
  await page.clock.fastForward(9000);
  await page.evaluate(() => updatePlayer(Spicetify.Player.data.item, []));
  assert.equal(await page.locator('[data-aura="videoStatus"]').isVisible(), true);
  await page.clock.fastForward(3500);
  assert.equal(await page.locator(".aura-hero").isVisible(), true);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  assert.deepEqual(errors, []);
});

test("cinema usa o vídeo nativo, sincroniza a letra e devolve o vinil e a fila com Esc", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { lyricsPosition: "below" }, undefined, videoFixture);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.getByRole("button", { name: "Cinema mode" }).click();
  const surface = page.locator("#main .VideoPlayer__container:popover-open");
  await surface.waitFor({ timeout: 3000 });
  await page.locator(".aura-wing-right .aura-lyric-line[aria-current=true]").waitFor({ timeout: 4000 });
  assert.equal(await page.locator(".aura-queue").isVisible(), false);
  assert.equal(await page.locator("video").count(), 1);
  const lyrics = page.locator('[data-aura="cinemaLyrics"]');
  await lyrics.click();
  assert.equal(await page.locator(".aura-wing-right").isVisible(), false);
  for (const width of [1920, 1200, 760]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() => {
      const target = document.querySelector(".aura-screen").getBoundingClientRect();
      const actual = document.querySelector("[data-aura-video]").getBoundingClientRect();
      return ["left", "top", "width", "height"].every(key => Math.abs(target[key] - actual[key]) < 1);
    }, null, { timeout: 2000 });
  }
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".aura-hero").isVisible(), true);
  assert.equal(await page.locator(".aura-queue").isVisible(), true);
  assert.equal(await page.locator("[data-aura-video], [popover]").count(), 0);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video", "switch-to-audio"]);
  assert.deepEqual(errors, []);
});

test("cinema ignora músicas sem clipe, restrições e podcasts, e não interfere na faixa seguinte", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, videoFixture);
  await page.keyboard.press("Control+Alt+KeyA");
  const button = page.locator('[data-aura="cinemaOpen"]');
  await page.evaluate(() => {
    globalThis.remote = true;
    updatePlayer(Spicetify.Player.data.item, ["switch-to-video"]);
  });
  assert.equal(await button.isVisible(), false);
  await page.evaluate(() => {
    globalThis.remote = false;
    updatePlayer(Spicetify.Player.data.item, ["switch-to-video"]);
  });
  await button.click();
  await page.locator("[data-aura-video]").waitFor({ timeout: 3000 });
  await page.evaluate(() => updatePlayer({ uri: "spotify:track:other", hasAssociatedVideo: true }, []));
  assert.equal(await button.isVisible(), false);
  assert.equal(await page.locator(".aura-hero").isVisible(), true);
  await page.evaluate(() => updatePlayer({ uri: "spotify:track:blocked" }, ["switch-to-video"],
    { "switch-to-video": { reasons: ["not_supported_by_device"] } }));
  assert.equal(await button.isVisible(), false);
  await page.evaluate(() => updatePlayer({ uri: "spotify:episode:podcast" }, ["switch-to-audio"]));
  assert.equal(await button.isVisible(), false);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  assert.deepEqual(errors, []);
});

test("cinema cancela a troca pendente quando a reprodução passa para outro aparelho", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, videoFixture);
  await page.clock.install();
  await page.evaluate(() => {
    Spicetify.Platform.PlayerAPI.sendSignal = action => sent.push(action);
  });
  await page.keyboard.press("Control+Alt+KeyA");
  const button = page.locator('[data-aura="cinemaOpen"]');
  await button.click();
  assert.equal(await page.locator('[data-aura="videoStatus"]').isVisible(), true);
  await page.evaluate(() => { globalThis.remote = true; });
  await page.clock.fastForward(1500);
  await page.locator(".aura-hero").waitFor({ timeout: 2500 });
  assert.equal(await button.isVisible(), false);
  await page.clock.fastForward(13_000);
  assert.equal(await page.locator('[data-aura="cinemaError"]').isVisible(), false);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  await page.evaluate(() => { globalThis.remote = false; });
  await button.waitFor({ timeout: 2500 });
  assert.deepEqual(errors, []);
});

test("cinema aguarda o vídeo ao voltar de uma janela oculta sem erro de tempo esgotado", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", {}, undefined, videoFixture);
  await page.clock.install();
  await page.keyboard.press("Control+Alt+KeyA");
  await page.evaluate(() => {
    globalThis.media = document.querySelector("video");
    media.remove();
    globalThis.visibility = hidden => {
      Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    };
  });
  await page.locator('[data-aura="cinemaOpen"]').click();
  await page.evaluate(() => visibility(true));
  await page.clock.fastForward(30_000);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video"]);
  await page.evaluate(() => {
    document.querySelector(".VideoPlayer__container").append(media);
    visibility(false);
  });
  await page.locator("[data-aura-video]:popover-open").waitFor({ timeout: 3000 });
  await page.clock.fastForward(13_000);
  assert.equal(await page.locator('[data-aura="cinemaError"]').isVisible(), false);
  assert.deepEqual(errors, []);
});

test("cinema retorna ao vinil se o vídeo não carregar e permite tentar de novo", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, videoFixture);
  await page.clock.install();
  await page.keyboard.press("Control+Alt+KeyA");
  await page.evaluate(() => { globalThis.media = document.querySelector("video"); media.remove(); });
  const button = page.locator('[data-aura="cinemaOpen"]');
  await button.click();
  await page.clock.fastForward(12_500);
  await page.locator('[data-aura="cinemaError"]').waitFor({ timeout: 2000 });
  assert.equal(await page.locator(".aura-hero").isVisible(), true);
  assert.deepEqual(await page.evaluate(() => sent), ["switch-to-video", "switch-to-audio"]);
  await page.evaluate(() => document.querySelector(".VideoPlayer__container").append(media));
  await button.click();
  await page.locator("[data-aura-video]").waitFor({ timeout: 3000 });
  assert.equal(await page.locator('[data-aura="cinemaError"]').isVisible(), false);
  assert.deepEqual(errors, []);
});

test("cinema mantém o vídeo já ativo no Spotify e restaura a posição da letra", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { lyricsPosition: "below" }, undefined, videoFixture);
  await page.evaluate(() => updatePlayer(Spicetify.Player.data.item, ["switch-to-audio"]));
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.locator('[data-aura="cinemaOpen"]').click();
  await page.locator("[data-aura-video]").waitFor({ timeout: 3000 });
  await page.locator('[data-aura="cinemaBack"]').click();
  assert.equal(await page.locator(".aura-scene #aura-lyrics").isVisible(), true);
  assert.equal(await page.locator("[data-aura-video]").count(), 0);
  assert.deepEqual(await page.evaluate(() => sent), []);
  assert.deepEqual(errors, []);
});

test("o catálogo imersivo abre álbuns, playlists e curtidas sem mudar de página no Spotify", { timeout: 25_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.evaluate((art) => {
    const { Platform, Player } = Spicetify;
    const album = { uri: "spotify:album:a", name: "Album A", artists: [{ name: "Band" }], images: [{ url: art }] };
    const playlist = { uri: "spotify:playlist:p", name: "Playlist P", owner: { name: "DJ" } };
    const song = { uri: "spotify:track:s", name: "Song S", artists: [{ name: "Band" }], duration: { milliseconds: 120000 } };
    globalThis.routes = [];
    globalThis.plays = [];
    Platform.History.push = (route) => routes.push(route);
    Player.playUri = (...args) => plays.push(args);
    Platform.LibraryAPI = {
      getContentsPrimaryFilterId: (type) => type,
      getContents: ({ filters }) => ({ items: filters ? [filters[0] === "album" ? album : playlist] : [album, playlist] }),
      getTracks: ({ offset, limit }) => ({
        items: Array.from({ length: offset ? 1 : limit }, (_, index) =>
          ({ ...song, name: "Liked " + (offset + index), album: { images: [{ url: art }] } })), totalLength: limit + 1,
      }),
    };
    Platform.PlaylistAPI = { getContents: (uri) => uri === playlist.uri ? { items: [{ ...song, uid: "copy" }] } : null };
    Spicetify.GraphQL = { Definitions: { queryAlbumTracks: "album" }, Request: (query, { uri }) => {
      if (uri !== album.uri || query !== "album") throw Error("Unexpected query");
      return { data: { albumUnion: { tracksV2: { items: [{ track: {
        ...song, artists: { items: [{ profile: { name: "Artist" } }] }, duration: { totalMilliseconds: 60000 },
      } }], totalCount: 1 } } } };
    } };
  }, albumArt);
  await page.keyboard.press("Control+Alt+KeyA");
  const click = (key) => page.locator('[data-aura="' + key + '"]').click();
  const cards = page.locator(".aura-catalog-card");
  const tracks = page.locator(".aura-catalog-track");
  await click("library");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 2);
  assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n => n.dataset.kind)), ["album", "playlist"]);
  assert.equal(await cards.locator(".aura-sleeve").count(), 2);
  assert.equal(await cards.first().locator(".aura-sleeve-disc img").getAttribute("src"), albumArt);
  assert.equal(await cards.last().locator(".aura-sleeve-disc").count(), 0);
  assert.equal(await page.locator('[data-aura="catalogCount"]').textContent(), "2 items");
  assert.equal(await page.locator(".aura-record-case").isVisible(), true);
  await cards.first().click();
  await tracks.first().waitFor();
  assert.match(await tracks.first().textContent(), /Song SArtist1:00/);
  await tracks.first().click();
  await page.keyboard.press("Escape");
  await page.locator('[data-filter="playlist"]').click();
  assert.equal(await cards.count(), 1);
  await cards.first().click();
  await tracks.first().click();
  await click("catalogBack");
  assert.equal(await cards.count(), 1);
  await click("favorites");
  await tracks.first().waitFor();
  assert.equal(await tracks.count(), 32);
  const pagination = page.locator('[data-aura="catalogRange"]');
  assert.equal(await pagination.textContent(), "1/2");
  assert.equal(await page.locator('[data-aura="catalogCount"]').textContent(), "33 songs");
  assert.equal(await page.locator(".aura-record-case").isVisible(), false);
  assert.equal(await page.locator(".aura-liked-art img").count(), 1);
  await click("catalogNext");
  assert.equal(await pagination.textContent(), "2/2");
  await page.getByText("Liked 32", { exact: true }).click();
  await click("catalogPrev");
  assert.equal(await pagination.textContent(), "1/2");
  await page.getByText("Liked 0", { exact: true }).waitFor();
  await click("now");
  await page.locator("#aura-title").waitFor();
  assert.equal(await page.locator(".aura-liked-art img").count(), 0);
  const { routes, plays } = await page.evaluate(() => ({ routes: globalThis.routes, plays: globalThis.plays }));
  assert.deepEqual(routes, []);
  assert.deepEqual(plays.map(([uri]) => uri), ["spotify:album:a", "spotify:playlist:p", "spotify:collection:tracks"]);
  assert.deepEqual(plays[1][2].skipTo, { uri: "spotify:track:s", uid: "copy" });
  assert.deepEqual(plays[2][2].skipTo, { uri: "spotify:track:s" });
  assert.equal(plays[2][2].useListPlatformPlay, true);
  assert.deepEqual(errors, []);
});

test("Curtidas mantém a sequência da coleção ao tocar em qualquer página sem aleatório", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.evaluate(() => {
    const { Player, Platform } = Spicetify;
    const songs = Array.from({ length: 35 }, (_, i) => ({
      uri: "spotify:track:liked" + i, name: "Liked " + (i + 1),
    }));
    Platform.LibraryAPI = {
      getTracks: ({ offset, limit }) => ({ items: songs.slice(offset, offset + limit), totalLength: songs.length }),
    };
    Player.playUri = (context, origin, options) => {
      const index = songs.findIndex((song) => song.uri === options?.skipTo?.uri);
      if (context !== "spotify:collection:tracks" || index < 0) throw Error("Missing collection or track");
      Player.data.item = songs[index];
      Player.data.nextItems = songs.slice(index + 1);
      Player.dispatchEvent(new Event("songchange"));
    };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="favorites"]').click();
  const next = page.locator('[data-aura="queueTracks"] strong').first();
  for (const number of [1, 32, 33]) {
    if (number === 33) await page.locator('[data-aura="catalogNext"]').click();
    await page.locator(".aura-catalog-track").getByText("Liked " + number, { exact: true }).click();
    assert.equal(await next.textContent(), "Liked " + (number + 1));
  }
  assert.deepEqual(errors, []);
});

test("o progresso do player fica em uma camada separada do vidro do menu", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { panelTransparency: 100 });
  await page.setViewportSize({ width: 1920, height: 1032 });
  await page.keyboard.press("Control+Alt+KeyA");
  const menu = page.locator(".aura-wing-left");
  const before = await menu.boundingBox();
  const layers = await menu.evaluate((node) => {
    const player = Spicetify.Player;
    player.getProgress = () => 90_000;
    player.dispatchEvent(new Event("onprogress"));
    return {
      z: getComputedStyle(node).zIndex,
      blur: getComputedStyle(node).backdropFilter,
      timeline: getComputedStyle(document.querySelector(".aura-timeline")).transform,
    };
  });
  assert.equal(await page.locator('[data-aura="seek"]').inputValue(), "500");
  assert.ok(Number(layers.z) > 0);
  assert.match(layers.blur, /blur\(/);
  assert.notEqual(layers.timeline, "none");
  assert.deepEqual(await menu.boundingBox(), before);
  assert.deepEqual(errors, []);
});

test("o disco sai da capa, retorna à mesma posição e cancela ao trocar de aba", { timeout: 25_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.evaluate(() => {
    const tracks = { items: [{ uri: "spotify:track:1", name: "Track", durationMs: 180000 }], totalCount: 1 };
    Spicetify.Platform.LibraryAPI = {
      getContents: () => ({ items: Array.from({ length: 22 }, (_, i) =>
        ({ name: "Record " + i, uri: "spotify:" + (i === 20 ? "playlist" : "album") + ":" + i })) }),
      getTracks: () => tracks,
    };
    Spicetify.GraphQL = { Definitions: { queryAlbumTracks: {} }, Request: () => ({ data: { albumUnion: { tracks } } }) };
    Spicetify.Platform.PlaylistAPI = { getContents: () => tracks };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="library"]').click();
  await page.locator(".aura-catalog-card").first().waitFor();
  const result = await page.evaluate(async () => {
    const body = document.querySelector(".aura-catalog-body");
    const cards = () => body.querySelectorAll(".aura-catalog-card");
    const flying = () => document.querySelector(".aura-release-disc.aura-in-flight");
    const finish = async () => {
      document.querySelectorAll(".aura-in-flight").forEach(node => node.getAnimations().forEach(a => a.finish()));
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    };
    body.scrollTop = body.scrollHeight;
    const scroll = body.scrollTop;
    cards()[19].click();
    await Promise.resolve();
    const start = flying().getAnimations()[0].effect.getTiming().direction;
    const album = !!flying().querySelector(".aura-release-center") &&
      !document.querySelector(".aura-fan-leaf");
    await finish();
    const stats = document.querySelector('[data-aura="releaseStats"]').textContent;
    document.querySelector('[data-aura="catalogBack"]').click();
    const back = flying().getAnimations()[0].effect.getTiming().direction;
    const restored = body.scrollTop === scroll && document.activeElement === cards()[19];
    cards()[20].click();
    const playlist = !!flying().querySelector(".aura-release-center") &&
      document.querySelectorAll(".aura-fan-leaf").length === 2;
    document.querySelector('[data-aura="catalogBack"]').click();
    const reverseFan = Array.from(document.querySelectorAll(".aura-fan-leaf"),
      leaf => leaf.getAnimations()[0].effect.getTiming().direction);
    document.querySelector('[data-aura="favorites"]').click();
    return { start, stats, back, restored, album, playlist, reverseFan, remaining: document.querySelectorAll(".aura-in-flight").length };
  });
  assert.deepEqual(result, { start: "normal", stats: "1 song · 3 min", back: "reverse", restored: true,
    album: true, playlist: true, reverseFan: ["reverse", "reverse"], remaining: 0 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-aura="library"]').click();
  await page.locator(".aura-catalog-card").first().click();
  assert.equal(await page.locator(".aura-in-flight").count(), 0);
  assert.equal(await page.locator(".aura-release-rotor").evaluate(node => node.getAnimations().length), 0);
  assert.deepEqual(errors, []);
});

test("os banners usam a maior capa, acompanham a navegação e admitem capas ausentes", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.route(albumArt + "-playlist", (route) => route.fulfill({ contentType: "image/png", body: wallpaper }));
  await page.route(albumArt + "-missing", (route) => route.abort());
  await page.evaluate((art) => {
    const empty = { items: [] };
    Spicetify.Platform.LibraryAPI = {
      getContents: () => ({ items: [
        { name: "Album", uri: "spotify:album:a", images: [{ url: art }] },
        { name: "Long title ".repeat(15), uri: "spotify:playlist:p",
          images: [{ url: art, width: 180 }, { url: art + "-playlist", width: 640 }] },
        { name: "Unavailable", uri: "spotify:playlist:b", images: [{ url: art + "-missing" }] },
        { name: "No art", uri: "spotify:playlist:c" },
      ] }),
      getTracks: () => empty,
    };
    Spicetify.Platform.PlaylistAPI = { getContents: () => empty };
    Spicetify.GraphQL = { Definitions: { queryAlbumTracks: {} }, Request: () => ({ data: { albumUnion: { tracks: empty } } }) };
  }, albumArt);
  await page.keyboard.press("Control+Alt+KeyA");
  const banner = page.locator(".aura-catalog-banner");
  const cards = page.locator(".aura-catalog-card");
  await page.locator('[data-aura="library"]').click();
  await cards.first().click();
  await banner.locator("img:visible").waitFor();
  assert.equal(await banner.locator("img").getAttribute("src"), albumArt);
  assert.equal(await page.locator(".aura-release-center img").getAttribute("src"), albumArt);
  await page.keyboard.press("Escape");
  assert.equal(await banner.locator("img").count(), 0);
  await cards.nth(1).click();
  await banner.locator("img:visible").waitFor();
  assert.equal(await banner.locator("img").getAttribute("src"), albumArt + "-playlist");
  assert.equal(await page.locator(".aura-release-print img:not(.aura-release-tint)").count(), 0);
  assert.equal(await page.locator(".aura-release-center img").getAttribute("src"), albumArt + "-playlist");
  assert.equal(await page.locator(".aura-release-center").textContent(), "");
  for (const width of [1440, 940, 390]) {
    await page.setViewportSize({ width, height: 820 });
    const art = await banner.boundingBox();
    const cover = await page.locator(".aura-release-center img").evaluate(async img => {
      await img.decode();
      const style = getComputedStyle(img);
      return [style.borderRadius, style.objectFit, img.offsetWidth === img.offsetHeight];
    });
    assert.deepEqual(cover, ["50%", "cover", true]);
    const title = await page.locator("#aura-catalog-title").boundingBox();
    assert.ok(title.x >= art.x && title.x + title.width <= art.x + art.width + 1);
    assert.ok(title.y >= art.y && title.y + title.height <= art.y + art.height + 1);
    assert.ok(art.width <= width);
  }
  await page.locator('[data-aura="favorites"]').click();
  assert.equal(await banner.isHidden(), true);
  await page.locator('[data-aura="library"]').click();
  for (const index of [2, 3]) {
    await cards.nth(index).click();
    await banner.waitFor({ state: "hidden" });
    assert.equal(await banner.locator("img").count(), 0);
    await page.locator(".aura-release-center:empty").waitFor();
    await page.locator('[data-aura="catalogBack"]').click();
  }
  assert.deepEqual(errors, []);
});

test("as curtidas ignoram respostas atrasadas, permitem tentar de novo e respeitam o Esc", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR");
  await page.evaluate(() => {
    let tries = 0;
    Spicetify.Platform.LibraryAPI = {
      getContents: () => new Promise((resolve) => { globalThis.finish = resolve; }),
      getTracks: () => {
        if (!tries++) throw Error("offline");
        return { items: [Spicetify.Player.data.item] };
      },
    };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="library"]').click();
  await page.waitForFunction(() => globalThis.finish);
  await page.locator('[data-aura="favorites"]').click();
  await page.evaluate(() => globalThis.finish({ items: [] }));
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await page.locator('.aura-catalog-track[aria-current="true"]').waitFor();
  assert.equal(await page.locator("#aura-catalog-title").textContent(), "Músicas curtidas");
  await page.keyboard.press("Escape");
  await page.locator("#aura-title").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#aura-immersive[open]").count(), 0);
  assert.deepEqual(errors, []);
});

test("avançar na fila reaproveita as linhas e anima só a faixa promovida", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.evaluate(() => {
    const { data } = Spicetify.Player;
    data.nextItems = Array.from({ length: 50 }, (_, i) => ({ ...data.item, uid: String(i), name: "Item " + i }));
  });
  await page.keyboard.press("Control+Alt+KeyA");
  assert.equal(await page.locator('[data-aura="queueCount"]').textContent(), "50");
  const result = await page.locator('[data-aura="queueTracks"]').evaluate((list) => {
    const before = Array.from(list.children);
    const player = Spicetify.Player;
    player.data.item = player.data.nextItems.shift();
    player.data.nextItems.push({ ...player.data.item, uid: "50", name: "Item 50" });
    player.dispatchEvent(new Event("songchange"));
    return {
      retained: before.filter((node) => node.isConnected).length,
      promoted: list.firstElementChild === before[1],
      moving: Array.from(list.children).filter((node) => node.getAnimations().length).length,
      last: list.lastElementChild.querySelector("strong").textContent,
    };
  });
  assert.deepEqual(result, { retained: 49, promoted: true, moving: 1, last: "Item 50" });
  await page.locator('[data-aura="settingsButton"]').click();
  await page.locator('[data-aura="reduceMotion"]').check();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".aura-record").evaluate((node) => node.getAnimations({ subtree: true }).length), 0);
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

test("o progresso agrupa eventos e aplica o último valor sem atrasar a pausa", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", {}, undefined, () => {
    const player = Spicetify.Player;
    const duration = player.getDuration;
    globalThis.durationReads = 0;
    player.getDuration = () => {
      durationReads++;
      return duration();
    };
    Spicetify.Platform.PlayerAPI = {
      getState: () => ({ ...player.data, item: { ...player.data.item } }),
    };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator("#aura-immersive[data-playing]").waitFor();
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:01:00Z"));
  await page.evaluate(() => {
    const player = Spicetify.Player;
    durationReads = 0;
    for (let step = 1; step <= 100; step++) {
      player.getProgress = () => step * 180;
      player.dispatchEvent(new Event("onprogress"));
    }
  });
  await page.clock.runFor(60);
  const seek = page.locator('[data-aura="seek"]');
  assert.equal(await seek.inputValue(), "100");
  assert.ok(await page.evaluate(() => durationReads <= 2));

  await page.evaluate(() => {
    const player = Spicetify.Player;
    player.data.isPaused = true;
    player.getProgress = () => 36_000;
    player.dispatchEvent(new Event("onprogress"));
    player.dispatchEvent(new Event("onplaypause"));
  });
  assert.equal(await seek.inputValue(), "200");
  assert.equal(await page.locator("#aura-immersive[data-playing]").count(), 0);
  assert.deepEqual(errors, []);
});

test("letras agendam as mudanças entre eventos do player e param ao pausar", { timeout: 20_000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false });
  await page.evaluate(() => {
    const player = Spicetify.Player;
    player.data.item.uri = "spotify:track:0123456789ABCDEFGHIJKL";
    Object.assign(player.data, { isPaused: true, positionAsOfTimestamp: 900 });
    Spicetify.CosmosAsync = { get: async () => ({ lyrics: { syncType: "LINE_SYNCED", lines: [
      { words: "A", startTimeMs: "1000", endTimeMs: "1280" },
      { words: "B", startTimeMs: "1160", endTimeMs: "1800" },
    ] } }) };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.locator(".aura-lyric-line").first().waitFor();
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:01:00Z"));
  await page.evaluate(() => {
    const player = Spicetify.Player;
    Object.assign(player.data, { isPaused: false, timestamp: Date.now(), speed: 2 });
    player.dispatchEvent(new Event("onplaypause"));
  });
  const current = page.locator('.aura-lyric-line[aria-current="true"]');
  await page.clock.runFor(55);
  assert.deepEqual(await current.allTextContents(), ["A"]);
  await page.clock.runFor(80);
  assert.deepEqual(await current.allTextContents(), ["A", "B"]);
  await page.clock.runFor(60);
  assert.deepEqual(await current.allTextContents(), ["B"]);
  await page.evaluate(() => {
    const player = Spicetify.Player;
    Object.assign(player.data, { isPaused: true, positionAsOfTimestamp: 1100 });
    player.dispatchEvent(new Event("onplaypause"));
  });
  await page.clock.runFor(400);
  assert.deepEqual(await current.allTextContents(), ["A"]);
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

const etapa1Effects = ["ambientSync", "vinylExchange", "lyricsSpotlight", "albumExperience"];

test("Etapa 1: quatro efeitos ativos por padrão e ajustes independentes persistidos", { timeout: 30000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false });
  const control = key => page.locator('[data-aura="' + key + '"]');
  const open = () => page.keyboard.press("Control+Alt+KeyA");
  const back = () => page.keyboard.press("Escape");
  const dialog = page.locator("dialog[open]");
  await open();
  assert.equal(await dialog.evaluate(node => node.hasAttribute("data-album-experience")), true);
  await control("settingsButton").click();
  const expected = Object.fromEntries(etapa1Effects.map(key => [key, true]));
  for (const key of etapa1Effects) {
    assert.equal(await control(key).isChecked(), true, key);
  }
  for (const key of etapa1Effects) {
    await control(key).uncheck();
    expected[key] = false;
    const saved = await page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")));
    for (const effect of etapa1Effects) {
      assert.equal(saved[effect], expected[effect], effect);
    }
  }
  await back();
  await back();
  await dialog.waitFor({ state: "hidden" });
  await open();
  assert.equal(await dialog.evaluate(node => node.hasAttribute("data-album-experience")), false);
  await control("settingsButton").click();
  for (const key of etapa1Effects) {
    assert.equal(await control(key).isChecked(), false, key);
    await control(key).check();
  }
  await back();
  await page.locator("dialog[open][data-album-experience]").waitFor();
  await back();
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
});

test("Etapa 1: letras laterais e redução de movimento preservam os controles", { timeout: 20000 }, async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false, lyricsPosition: "side" });
  await page.keyboard.press("Control+Alt+KeyA");
  const lyrics = page.locator('[data-aura="lyricsButton"]');
  const spotlight = page.locator("dialog[open][data-lyrics-spotlight]");
  await lyrics.click();
  await spotlight.waitFor();
  await lyrics.click();
  await spotlight.waitFor({ state: "detached" });
  await page.locator('[data-aura="settingsButton"]').click();
  await page.locator('[data-aura="lyricsSpotlight"]').uncheck();
  await page.locator('[data-aura="reduceMotion"]').check();
  await page.keyboard.press("Escape");
  await lyrics.click();
  await page.locator("#aura-lyrics").waitFor();
  assert.equal(await spotlight.count(), 0);
  await page.locator("dialog[open][data-reduced]").waitFor();
  assert.equal(await page.locator(".aura-record").evaluate(node => node.getAnimations({ subtree: true }).length), 0);
  await lyrics.click();
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
});

test("a troca de disco preserva o player e sai ao abrir um álbum", { timeout: 20000 }, async t => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, incompleteLibrary);
  await page.route(albumArt + "-b", route => route.fulfill({
    contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" }, body: wallpaper,
  }));
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="cover"]').waitFor();
  await page.locator(".aura-ambient").waitFor();
  const outgoing = await page.evaluate(src => {
    const p = Spicetify.Player;
    p.data.item = { uri: "spotify:track:other", name: "B", metadata: { image_url: src } };
    p.dispatchEvent(new Event("songchange"));
    return document.querySelector(".aura-vinyl-exit img")?.src;
  }, albumArt + "-b");
  assert.equal(outgoing, albumArt);
  assert.equal(await page.locator('[data-aura="cover"]').getAttribute("src"), albumArt + "-b");
  await page.locator('[data-aura="library"]').click();
  assert.equal(await page.locator(".aura-vinyl-exit").count(), 0);
  await page.locator('.aura-catalog-card[data-kind="album"]').click();
  await page.locator("[data-album-open] .aura-album-package").waitFor();
  await page.locator('[data-aura="catalogBack"]').click();
  assert.equal(await page.locator("[data-album-open]").count(), 0);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator(".aura-ambient").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
});

test("o imersivo centraliza a letra, anima versos espaçados e mantém o cabeçalho livre", { timeout: 20000 }, async t => {
  const { page, errors } = await prepareBundle(t, "en-GB", { reduceMotion: false, nativeLayout: false });
  await page.evaluate(() => {
    const p = Spicetify.Player;
    p.data.item.uri = "spotify:track:0123456789ABCDEFGHIJKL";
    p.data.isPaused = true;
    p.data.positionAsOfTimestamp = 4100;
    Spicetify.CosmosAsync = { get: async () => ({ lyrics: { syncType: "LINE_SYNCED",
      lines: Array.from({ length: 9 }, (_, i) => ({ words: "Verse " + i, startTimeMs: String(2000 * i) })),
    } }) };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  assert.equal(await page.locator(".aura-island, [data-aura=dynamicIsland]").count(), 0);
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.locator(".aura-lyric-line[aria-current]").waitFor();
  await page.locator(".aura-wing-right").evaluate(n => Promise.all(n.getAnimations().map(a => a.finished)));
  const panels = await page.evaluate(() => [".aura-wing-left", ".aura-wing-right", ".aura-scene"].map(s => {
    const r = document.querySelector(s).getBoundingClientRect();
    return [r.left, r.right];
  }));
  assert.ok(panels[0][1] < panels[1][0] && panels[1][1] < panels[2][0]);
  assert.ok(Math.abs((panels[1][0] + panels[1][1]) / 2 - 720) < 2);
  assert.equal(await page.locator(".aura-scene .aura-record").isVisible(), true);
  const change = ms => page.evaluate(position => {
    const p = Spicetify.Player;
    p.data.positionAsOfTimestamp = position;
    p.dispatchEvent(new Event("onplaypause"));
    const flow = document.querySelector(".aura-lyrics-flow");
    return [flow.querySelector("[aria-current]")?.textContent, flow.getAnimations()[0]?.effect.getTiming().duration];
  }, ms);
  assert.deepEqual(await change(6100), ["Verse 3", 590]);
  assert.deepEqual(await change(8100), ["Verse 4", 590]);
  await page.locator(".aura-lyrics-flow").evaluate(n => Promise.all(n.getAnimations().map(a => a.finished)));
  const error = await page.locator(".aura-lyric-line[aria-current]").evaluate(row => {
    const middle = n => n.getBoundingClientRect().top + n.offsetHeight / 2;
    return Math.abs(middle(row) - middle(row.closest(".aura-lyrics-scroll")));
  });
  assert.ok(error < 2, `Verse off center by ${error}px`);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(await change(10100), ["Verse 5", undefined]);
  await page.locator('[data-aura="library"]').click();
  assert.equal(await page.locator(".aura-header .aura-island").count(), 0);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
});

test("a capa central e os sulcos do álbum giram no mesmo eixo", { timeout: 20000 }, async t => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, incompleteLibrary);
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="library"]').click();
  await page.locator('.aura-catalog-card[data-kind="album"]').click();
  const rotor = page.locator(".aura-album-pair .aura-release-rotor");
  await rotor.waitFor();
  const state = await rotor.evaluate(node => {
    const [spin] = node.getAnimations();
    spin.pause();
    spin.currentTime = 6000;
    return {
      center: !!node.querySelector(".aura-release-center img"),
      grooves: !!node.querySelector(".aura-release-print"),
      angle: Math.round(new DOMMatrix(getComputedStyle(node).transform).b),
    };
  });
  assert.deepEqual(state, { center: true, grooves: true, angle: 1 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await rotor.evaluate(n => n.getAnimations().length), 0);
  assert.deepEqual(errors, []);
});

test("o vinil flutuante acompanha o player, abre o imersivo e sai sem deixar cópias", async (t) => {
  const { page, errors } = await launchDesktop(t);
  await page.locator(".aura-startup-shade").waitFor({ state: "attached" });
  await page.keyboard.press("Escape");
  const button = page.locator("button.aura-launch");
  assert.equal(await button.count(), 1);
  assert.equal(await button.getAttribute("aria-keyshortcuts"), "Control+Alt+A");
  assert.equal(await button.locator("img").getAttribute("src"), albumArt);
  const spin = () => button.locator(".aura-launch-art").evaluate(node => getComputedStyle(node).animationPlayState);
  assert.equal(await spin(), "running");
  await page.evaluate(() => {
    Spicetify.Player.data.isPaused = true;
    Spicetify.Player.dispatchEvent(new Event("onplaypause"));
  });
  assert.equal(await spin(), "paused");
  await button.click();
  const flight = page.locator("#aura-immersive[open] > .aura-launch-flight");
  await flight.waitFor({ state: "attached", timeout: 2000 });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".aura-launch-flight").count(), 0);
  assert.equal(await button.evaluate(node => document.activeElement === node), true);
  await button.press("Enter");
  await flight.waitFor({ state: "attached", timeout: 2000 });
  await flight.waitFor({ state: "detached" });
  assert.equal(await page.locator("#aura-immersive[open] .aura-record").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 940, height: 820 });
  await page.waitForFunction(() => {
    const button = document.querySelector(".aura-launch").getBoundingClientRect();
    const dock = document.querySelector(".desktop-dock").getBoundingClientRect();
    return button.bottom < dock.top && button.right <= innerWidth;
  });
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  assert.equal(await button.count(), 0);
  assert.deepEqual(errors, []);
});

test("vinil sem capa e com movimento reduzido abre diretamente mesmo sem painéis flutuantes", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { nativeLayout: false }, undefined, () => {
    Spicetify.Player.data.item = null;
    Spicetify.Playbar = { Button: class { constructor() { globalThis.legacyButton = true; } } };
  });
  const button = page.locator("button.aura-launch");
  assert.match(await button.getAttribute("aria-label"), /Modo imersivo/);
  assert.equal(await page.evaluate(() => Boolean(globalThis.legacyButton)), false);
  assert.equal(await button.locator("img").getAttribute("src"), null);
  assert.equal(await button.locator(".aura-launch-art").evaluate(node => node.getAnimations().length), 0);
  await button.click();
  assert.equal(await page.locator("#aura-immersive[open]").isVisible(), true);
  assert.equal(await page.locator(".aura-launch-flight").count(), 0);
  assert.deepEqual(errors, []);
});

test("AURA Scenes salva o visual, preserva atalhos e acessibilidade e confirma a exclusão", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { titleFont: "Georgia", panelTransparency: 63, accent: "#876543" });
  const ui = key => page.locator('[data-aura="' + key + '"]');
  await page.keyboard.press("Control+Alt+KeyA");
  await ui("settingsButton").click();
  await ui("sceneName").fill("Fim de tarde");
  await ui("sceneSave").click();
  const scene = page.getByRole("group", { name: "Fim de tarde", exact: true });
  await scene.waitFor({ timeout: 2500 });
  await ui("sceneName").fill("Fim de tarde");
  await ui("sceneSave").click();
  assert.equal(await scene.count(), 1);
  await ui("key").selectOption("J");
  await ui("reduceMotion").uncheck();
  await ui("titleFont").selectOption("Outfit");
  await ui("panelTransparency").press("Home");
  await scene.getByRole("button", { name: "Aplicar" }).click();
  assert.equal(await ui("titleFont").inputValue(), "Georgia");
  assert.equal(await ui("panelTransparency").inputValue(), "63");
  assert.equal(await ui("key").inputValue(), "J");
  assert.equal(await ui("reduceMotion").isChecked(), false);
  const saved = () => page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:scenes:v1")));
  assert.equal((await saved())[0].look.accent, "#876543");
  await scene.getByRole("button", { name: "Excluir" }).click();
  assert.equal((await saved()).length, 1);
  await scene.getByRole("button", { name: "Confirmar exclusão" }).click();
  assert.equal((await saved()).length, 0);
  assert.deepEqual(errors, []);
});

test("AURA Scenes só substitui JSON danificado com confirmação explícita", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, () => {
    Spicetify.LocalStorage.set("aura:scenes:v1", "{incompleto");
  });
  const saved = () => page.evaluate(() => Spicetify.LocalStorage.get("aura:scenes:v1"));
  const name = page.locator('[data-aura="sceneName"]');
  const save = page.locator('[data-aura="sceneSave"]');
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="settingsButton"]').click();
  await name.fill("Tarde");
  await name.press("Enter");
  assert.equal(await save.textContent(), "Substituir cenas");
  await name.focus();
  await save.click();
  assert.equal(await saved(), "{incompleto");
  await save.click();
  assert.equal(JSON.parse(await saved())[0].name, "Tarde");
  assert.equal(await save.textContent(), "Salvar visual");
  assert.deepEqual(errors, []);
});

test("o foco esconde os painéis e o Esc devolve a navegação sem fechar o imersivo", async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.locator('[data-aura="focusMode"]').click();
  assert.equal(await page.locator("#aura-immersive[data-focus]").isVisible(), true);
  assert.equal(await page.locator(".aura-wing:visible").count(), 0);
  assert.equal(await page.locator('[data-aura="play"]').isVisible(), true);
  assert.equal(await page.locator('[data-aura="seek"]').isVisible(), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".aura-wing:visible").count(), 2);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#aura-immersive[open]").count(), 0);
  assert.deepEqual(errors, []);
});

test("o mini player segue eventos, executa controles, volta ao vinil e desconecta ao sair", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, () => {
    const p = Spicetify.Player;
    p.togglePlay = () => {
      p.data.isPaused = !p.data.isPaused;
      p.dispatchEvent(new Event("onplaypause"));
    };
    p.next = () => {
      p.data.item = p.data.nextItems[0];
      p.dispatchEvent(new Event("songchange"));
    };
    p.back = () => { throw Error("offline"); };
  });
  const mini = page.locator("#aura-mini");
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="miniButton"]').click();
  await mini.waitFor({ timeout: 2500 });
  assert.equal(await page.locator("#aura-immersive").isVisible(), false);
  assert.equal(await page.locator(".aura-launch").isVisible(), false);
  const play = mini.locator(".play");
  const label = await play.getAttribute("aria-label");
  await play.click();
  assert.notEqual(await play.getAttribute("aria-label"), label);
  await mini.locator('[data-method="next"]').click();
  assert.equal(await mini.locator("strong").textContent(), "Próxima faixa");
  await mini.locator('[data-method="back"]').click();
  assert.ok(await mini.locator("p").textContent());
  await mini.locator(".record").click();
  assert.equal(await mini.count(), 0);
  assert.equal(await page.locator('[data-aura="title"]').textContent(), "Próxima faixa");
  await page.locator('[data-aura="miniButton"]').click();
  await mini.locator(".close").click();
  assert.equal(await page.locator(".aura-launch").isVisible(), true);
  assert.equal(await page.locator("html[data-aura-mini]").count(), 0);
  assert.deepEqual(errors, []);
});

test("o Mini Player ignora falhas de uma janela já fechada", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", {}, undefined, () => {
    Spicetify.Player.next = () => new Promise((_, reject) => { window.failPrevious = reject; });
  });
  const mini = page.locator("#aura-mini");
  const open = async () => {
    await page.keyboard.press("Control+Alt+KeyA");
    await page.locator('[data-aura="miniButton"]').click();
    await mini.waitFor({ timeout: 2500 });
  };
  await open();
  await mini.locator('[data-method="next"]').click();
  await mini.locator(".close").click();
  await open();
  await page.evaluate(() => failPrevious(new Error("offline")));
  assert.equal(await mini.locator("p").textContent(), "");
  assert.deepEqual(errors, []);
});

test("Music Journey desconta buffering mesmo em eventos de progresso consecutivos", async () => {
  const { createJourney } = await import("../Extensions/aura-native/session.mjs");
  const player = new EventTarget();
  player.data = { item: { uri: "spotify:track:test" }, isPaused: false };
  let time = 0;
  const lifetime = new AbortController();
  const journey = createJourney({ player, signal: lifetime.signal, describe: () => ({}), now: () => time });
  time = 200;
  player.data.isBuffering = true;
  player.dispatchEvent(new Event("onprogress"));
  time = 5000;
  player.data.isBuffering = false;
  player.dispatchEvent(new Event("onprogress"));
  assert.equal(journey.snapshot().total, 200);
  time += 300;
  assert.equal(journey.snapshot().total, 500);
  lifetime.abort();
});

test("Music Journey soma só reprodução, agrupa repetições e não persiste o histórico", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR");
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="sessionButton"]').click();
  const result = await page.evaluate(() => {
    const p = Spicetify.Player;
    const first = p.data.item;
    const second = { ...first, name: "Outra", uri: "spotify:track:second" };
    const time = performance.now();
    let elapsed = 0;
    performance.now = () => time + elapsed;
    const event = (ms, item, paused = false, buffering = false) => {
      elapsed += ms;
      Object.assign(p.data, { item, isPaused: paused, isBuffering: buffering });
      p.dispatchEvent(new Event("songchange"));
    };
    const select = key => document.querySelector('[data-session="' + key + '"]');
    select("clear").click();
    select("clear").click();
    event(62000, first, true);
    event(50000, first);
    event(10000, second);
    event(15000, first, false, true);
    event(40000, first);
    event(3000, first, true);
    select("tracking").click();
    event(15000, second);
    const counts = ["total", "tracks", "artists"].map(key => select(key).textContent);
    const top = [...document.querySelectorAll(".aura-journey li:not([hidden]) time")].map(el => el.textContent);
    select("clear").click();
    select("clear").click();
    return { counts, top, cleared: select("tracks").textContent, disabled: Spicetify.LocalStorage.get("aura:journey-disabled") };
  });
  assert.deepEqual(result, { counts: ["01:30", "2", "1"], top: ["01:15", "00:15"], cleared: "0", disabled: "1" });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#aura-immersive[open]").count(), 1);
  assert.equal(await page.locator("#aura-session").isVisible(), false);
  assert.deepEqual(errors, []);
});

async function startSleepTest(t) {
  const result = await prepareBundle(t, "en-GB", {}, undefined, () => {
    window.check = { level: .8, writes: [], pauses: 0 };
    Spicetify.Platform.ConnectDevicesAPI = { getActiveDevice: () => ({ id: "pc", isLocal: true }) };
    Spicetify.Player.getVolume = () => check.level;
    Spicetify.Player.setVolume = n => { check.writes.push(n); check.level = n; };
    Spicetify.Player.pause = () => {
      check.pauses++;
      Spicetify.Player.data.isPaused = true;
      Spicetify.Player.dispatchEvent(new Event("onplaypause"));
    };
  });
  const { page } = result;
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="sessionButton"]').click();
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.evaluate(() => {
    document.querySelector('[data-minutes="15"]').click();
    const input = document.querySelector('[data-session="minutes"]');
    input.value = "1";
    input.dispatchEvent(new Event("input"));
    document.querySelector('[data-session="start"]').click();
  });
  assert.equal(await page.locator('[data-session="countdown"]').textContent(), "01:00");
  return result;
}

test("Sleep Mode funciona fora do imersivo, reduz aos poucos, pausa e restaura apenas o volume do Spotify", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#aura-immersive").isVisible(), false);
  await page.clock.runFor(30000);
  assert.equal(await page.evaluate(() => check.writes.length), 0);
  await page.clock.runFor(15000);
  assert.equal(await page.evaluate(() => check.level), .4);
  await page.clock.runFor(16000);
  const { pauses, level, writes } = await page.evaluate(() => check);
  assert.equal(pauses, 1);
  assert.equal(level, .8);
  assert.equal(writes.slice(0, -1).every((n, i) => !i || n < writes[i - 1]), true);
  assert.deepEqual(errors, []);
});

test("Sleep Mode permite cancelar no meio do fade e preserva o volume escolhido pelo usuário", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.clock.fastForward(45000);
  assert.equal(await page.evaluate(() => check.level), .4);
  await page.locator('[data-session="cancel"]').evaluate(button => button.click());
  await page.clock.runFor(17000);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level]), [0, .8]);
  await page.locator('[data-session="start"]').evaluate(button => button.click());
  await page.clock.fastForward(46000);
  await page.evaluate(() => { check.level = .57; });
  await page.clock.runFor(15000);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level]), [1, .57]);
  assert.deepEqual(errors, []);
});

test("Sleep Mode não pausa nem altera o volume de outro dispositivo no Spotify Connect", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.evaluate(() => {
    Spicetify.Platform.ConnectDevicesAPI.getActiveDevice = () => ({ id: "phone", isLocal: false });
    Spicetify.Player.dispatchEvent(new Event("songchange"));
  });
  await page.clock.fastForward(70000);
  assert.deepEqual(await page.evaluate(() => check), { level: .8, writes: [], pauses: 0 });
  assert.equal(await page.locator('[data-session="start"]').isVisible(), true);
  assert.deepEqual(errors, []);
});

test("a contagem visual descansa sem foco enquanto o temporizador continua ativo", async (t) => {
  const { page, errors } = await startSleepTest(t);
  const display = page.locator('[data-session="countdown"]');
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.clock.runFor(12000);
  assert.equal(await display.textContent(), "01:00");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  assert.equal(await display.textContent(), "00:48");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.clock.fastForward(50000);
  assert.equal(await page.evaluate(() => check.pauses), 1);
  assert.deepEqual(errors, []);
});

test("Sleep Mode mantém o fade até a pausa tardia ser confirmada e o áudio esvaziar", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.evaluate(() => {
    const p = Spicetify.Player;
    p.pause = () => {
      check.pauses++;
      setTimeout(() => { p.data.isPaused = true; }, 450);
      return Promise.resolve();
    };
  });
  await page.clock.fastForward(45000);
  await page.clock.runFor(15600);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level, Spicetify.Player.data.isPaused]), [1, .01, true]);
  await page.clock.runFor(400);
  assert.equal(await page.evaluate(() => check.level), .8);
  assert.deepEqual(errors, []);
});

test("Sleep Mode nunca sobe o volume quando o Spotify não confirma a pausa", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.evaluate(() => { Spicetify.Player.pause = () => { check.pauses++; }; });
  await page.clock.fastForward(45000);
  await page.clock.runFor(21000);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level]), [1, .01]);
  assert.match(await page.locator('[data-session="note"]').textContent(), /unconfirmed/);
  await page.locator('[data-session="start"]').evaluate(button => button.click());
  await page.evaluate(() => { Spicetify.Player.pause = () => Promise.reject(new Error("unavailable")); });
  await page.clock.runFor(61000);
  assert.equal(await page.evaluate(() => check.level), .01);
  assert.deepEqual(errors, []);
});

test("clicar na letra ou no painel mantém a bolinha e a transição para o próximo verso", async t => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, () => {
    const p = Spicetify.Player;
    p.data.item.uri = "spotify:track:0123456789ABCDEFGHIJKL";
    p.data.isPaused = true;
    p.data.positionAsOfTimestamp = 4100;
    Spicetify.CosmosAsync = { get: async () => ({ lyrics: { syncType: "LINE_SYNCED",
      lines: Array.from({ length: 8 }, (_, i) => ({ words: "Linha de teste " + i, startTimeMs: String(i * 2000) })),
    } }) };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  const scroll = page.locator(".aura-lyrics-scroll");
  const ball = scroll.locator(".aura-lyric-ball");
  await ball.waitFor({ timeout: 3000 });
  await scroll.locator("[aria-current]").click();
  assert.equal(await scroll.getAttribute("data-manual"), null);
  assert.equal(await ball.count(), 1);
  await scroll.click({ position: { x: 22, y: 32 } });
  await scroll.press("Shift");
  assert.equal(await scroll.getAttribute("data-manual"), null);
  const next = await scroll.evaluate(node => {
    const p = Spicetify.Player;
    p.data.positionAsOfTimestamp = 6100;
    p.dispatchEvent(new Event("onplaypause"));
    const sheet = node.querySelector(".aura-lyrics-flow");
    sheet.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    return [sheet.querySelector("[aria-current] .aura-lyric-ball")?.parentNode.textContent,
      sheet.getAnimations()[0]?.effect.getTiming().duration];
  });
  assert.deepEqual(next, ["Linha de teste 3", 590]);
  await scroll.press("PageDown");
  assert.equal(await scroll.getAttribute("data-manual"), "");
  assert.equal(await ball.count(), 0);
  assert.deepEqual(errors, []);
});

test("a bolinha acompanha palavras, respeita pausa manual, busca e movimento reduzido", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false, nativeLayout: false });
  await page.evaluate(() => {
    const p = Spicetify.Player;
    p.data.item.uri = "spotify:track:0123456789ABCDEFGHIJKL";
    p.data.isPaused = true;
    p.data.positionAsOfTimestamp = 1100;
    Spicetify.CosmosAsync = { get: async () => ({ lyrics: { syncType: "LINE_SYNCED", lines: [
      { words: "Azul Lima Rosa Neve", startTimeMs: "1000" },
      { words: "Outras cores", startTimeMs: "3000" },
    ] } }) };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  const ball = page.locator(".aura-lyric-ball");
  await ball.waitFor({ timeout: 3000 });
  assert.equal(await ball.getAttribute("data-timing"), "estimated");
  const result = await page.evaluate(() => {
    const p = Spicetify.Player;
    const dot = document.querySelector(".aura-lyric-ball");
    const first = dot.offsetLeft;
    p.data.positionAsOfTimestamp = 1600;
    p.dispatchEvent(new Event("onplaypause"));
    const second = dot.offsetLeft;
    const frames = dot.getAnimations()[0]?.effect.getKeyframes();
    p.data.positionAsOfTimestamp = 1100;
    p.dispatchEvent(new Event("onplaypause"));
    return { moved: second > first, arc: frames?.length, back: dot.offsetLeft === first, text: dot.parentNode.textContent };
  });
  assert.deepEqual(result, { moved: true, arc: 10, back: true, text: "Azul Lima Rosa Neve" });
  await page.locator(".aura-lyrics-scroll").dispatchEvent("wheel");
  assert.equal(await ball.count(), 0);
  await page.locator('[data-aura="lyricsButton"]').click();
  await page.locator('[data-aura="lyricsButton"]').click();
  await ball.waitFor({ timeout: 3000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ball.waitFor({ state: "hidden", timeout: 2000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await ball.waitFor({ timeout: 3000 });
  await page.locator('[data-aura="settingsButton"]').click();
  await page.locator('[data-aura="lyricsBall"]').uncheck();
  await page.keyboard.press("Escape");
  assert.equal(await ball.count(), 0);
  assert.equal(await page.evaluate(() => JSON.parse(Spicetify.LocalStorage.get("aura:preferences")).lyricsBall), false);
  assert.deepEqual(errors, []);
});

test("a bolinha prioriza tempos reais, ignora espaços e desaparece entre palavras", async (t) => {
  const { page, errors } = await prepareBundle(t, "en-GB");
  const source = await readFile(asset("Extensions/aura-lyrics/bounce.mjs"), "utf8");
  const result = await page.evaluate(async code => {
    const { createBouncingBall } = await import("data:text/javascript," + encodeURIComponent(code));
    const marker = createBouncingBall();
    const row = document.createElement("p");
    row.style.position = "relative";
    document.body.append(row);
    const line = { words: [
      { text: "North", startMs: 100, endMs: 400 }, { text: " ", startMs: 400 },
      { text: "South", startMs: 1250, endMs: 1400 },
    ] };
    const words = line.words.map(({ text }) => {
      const span = document.createElement("span");
      span.textContent = text;
      row.append(span);
      return span;
    });
    const entry = { row, words };
    const at = time => {
      const next = marker.move(entry, line, 2000, time, false);
      return [next, row.querySelector(".aura-lyric-ball")?.dataset.timing ?? null];
    };
    const data = [at(0), at(100), at(401), at(1250), at(1400)];
    marker.clear();
    row.remove();
    return data;
  }, source);
  assert.deepEqual(result, [[100, null], [400, "word"], [1250, null], [1400, "word"], [Infinity, null]]);
  assert.deepEqual(errors, []);
});

test("Alt+Tab suspende o imersivo e retoma a letra sem repetir a consulta", async (t) => {
  const { page, errors } = await prepareBundle(t, "pt-BR", { reduceMotion: false }, undefined, () => {
    const p = Spicetify.Player;
    p.data.item.uri = "spotify:track:0123456789ABCDEFGHIJKL";
    p.data.positionAsOfTimestamp = 1100;
    p.data.isPaused = true;
    window.probe = { reads: 0, lookups: 0 };
    Spicetify.Platform.PlayerAPI = { getState() { probe.reads++; return p.data; } };
    Spicetify.CosmosAsync = { get: async () => {
      probe.lookups++;
      return { lyrics: { syncType: "LINE_SYNCED", lines: [
        { words: "Primeira linha", startTimeMs: "1000" },
        { words: "Segunda linha", startTimeMs: "3000" },
      ] } };
    } };
  });
  await page.keyboard.press("Control+Alt+KeyA");
  await page.locator('[data-aura="lyricsButton"]').click();
  const line = page.locator('.aura-lyrics-flow [aria-current="true"]');
  await line.waitFor({ timeout: 3000 });
  assert.equal(await line.textContent(), "Primeira linha");
  const idle = await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    const p = Spicetify.Player;
    probe.reads = 0;
    p.data.positionAsOfTimestamp = 3100;
    for (let i = 0; i < 100; i++) p.dispatchEvent(new Event("onprogress"));
    p.dispatchEvent(new Event("onplaypause"));
    return probe.reads;
  });
  assert.equal(idle, 0);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  assert.equal(await line.textContent(), "Segunda linha");
  assert.equal(await page.evaluate(() => probe.lookups), 1);
  assert.equal(await page.locator(".aura-lyric-ball").count(), 1);
  assert.deepEqual(errors, []);
});

test("Sleep Mode libera o cancelamento quando a escrita de volume não responde", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.evaluate(() => {
    Spicetify.Player.setVolume = () => new Promise(() => {});
  });
  await page.clock.fastForward(45000);
  await page.locator('[data-session="cancel"]').evaluate(node => node.click());
  await page.clock.runFor(2100);
  const start = page.locator('[data-session="start"]');
  assert.equal(await start.isVisible(), true);
  await page.evaluate(() => { Spicetify.Platform.ConnectDevicesAPI.getActiveDevice = () => null; });
  await start.evaluate(node => node.click());
  assert.equal(await start.isVisible(), true);
  await page.clock.fastForward(61000);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level]), [0, .8]);
  assert.deepEqual(errors, []);
});

test("Sleep Mode respeita o volume zerado no último passo do fade", async (t) => {
  const { page, errors } = await startSleepTest(t);
  await page.clock.fastForward(59500);
  assert.equal(await page.evaluate(() => check.level), .01);
  await page.evaluate(() => { check.level = 0; });
  await page.clock.runFor(1000);
  assert.deepEqual(await page.evaluate(() => [check.pauses, check.level]), [1, 0]);
  assert.deepEqual(errors, []);
});

test("Alt+Tab restaura a transparência imediatamente mesmo com o desfoque suspenso", async (t) => {
  const { page, errors } = await launchDesktop(t, { panelTransparency: 100 }, true);
  await page.clock.runFor(250);
  for (let i = 0; i < 4; i++) await page.clock.fastForward(120);
  await page.clock.runFor(340);
  const state = event => page.evaluate(type => {
    if (type) window.dispatchEvent(new Event(type));
    const panels = ["#main-view", "#aura-scene"].map(selector => getComputedStyle(document.querySelector(selector)));
    return {
      alpha: panels.map(style => style.backgroundColor),
      lite: document.documentElement.hasAttribute("data-aura-lite"),
      filters: panels.map(style => style.backdropFilter),
    };
  }, event);
  const unfocused = await state("blur");
  for (const color of unfocused.alpha) assert.match(color, /, 0\.82\)$/);
  const focused = await state("focus");
  assert.equal(focused.lite, true);
  assert.deepEqual(focused.filters, ["none", "none"]);
  for (const color of focused.alpha) assert.match(color, /, 0\.17\)$/);
  for (let i = 0; i < 5; i++) await page.clock.fastForward(100);
  assert.deepEqual(await state(), focused);
  assert.equal(await page.locator("html[data-aura-native-motion]").count(), 1);
  await page.locator(".aura-launch").evaluate(button => button.click());
  assert.equal(await page.locator(".aura-launch-flight").count(), 1);
  assert.equal(await page.locator(".aura-disc").evaluate(node => getComputedStyle(node).animationPlayState), "running");
  assert.deepEqual(errors, []);
});
