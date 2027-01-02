import type { Page } from "@playwright/test";

import type { ISite } from "./helpers/site.helper.ts";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { openPawn, openText } from "./helpers/code.helper.ts";
import { addTextDraw } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { closeSettings, onTab, openRecent, openSettings, pickFromMenu, readTabs, recordShortcut, renameDocument, saveStatus, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { serveSite } from "./helpers/site.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { visitBefore } from "./helpers/visit.helper.ts";



/**
 * @description
 * What the manifest of the editor says, as far as the tests read it
 */
interface IManifest {

  /**
   * @description
   * What the editor is to people, in a sentence
   */
  readonly description: string;

  /**
   * @description
   * The icons of the editor, each with where it is, how large it is and what it is for
   */
  readonly icons: ReadonlyArray<{ readonly src: string; readonly sizes: string; readonly type: string; readonly purpose?: string }>;
}

// The worker is what is tested here: every other spec blocks it.
test.use({ serviceWorkers: "allow" });

let site: ISite;

/**
 * @description
 * Open the editor at the address of the site, where it was before, and wait for it to show
 *
 * @param page - The page to open it on
 * @returns A promise that settles once the editor shows
 */
async function open(page: Page): Promise<void> {
  await visitBefore(page);
  await page.goto(site.url);
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
}

/**
 * @description
 * Reload the editor, and wait for it to show
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the editor shows again
 */
async function reload(page: Page): Promise<void> {
  await page.reload();
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
}

/**
 * @description
 * Wait for a service worker to serve the page, from when on the page is answered from what the browser kept
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once a worker serves the page
 */
async function waitForWorker(page: Page): Promise<void> {
  await expect.poll(async () => page.evaluate<boolean>("navigator.serviceWorker.controller !== null")).toBe(true);
}

/**
 * @description
 * Have the browser look for a new version of the editor
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the server answered
 */
async function look(page: Page): Promise<void> {
  await page.evaluate("navigator.serviceWorker.getRegistration().then(found => found.update()).then(() => undefined)");
}

/**
 * @description
 * Read the note of the version the page is of, which a version published by a test holds in a comment
 *
 * @param page - The page the editor is on
 * @returns The note, or null for the build as it was made, and while the page is on its way to another
 */
async function readVersion(page: Page): Promise<string | null> {
  return page.evaluate<string | null>("/<!-- (\\w+) -->/.exec(document.documentElement.innerHTML)?.[1] ?? null").catch(() => null);
}

/**
 * @description
 * Watch how the workers of the site stand, from a page that need not be the editor: a page of the editor would keep
 * the browser from handing over to a new version
 *
 * @param page - The page to watch from
 * @returns A promise that settles with how each worker stands, by its id, which is kept up to date
 */
async function watchWorkers(page: Page): Promise<ReadonlyMap<string, string>> {
  const session = await page.context().newCDPSession(page);
  const workers = new Map<string, string>();

  session.on("ServiceWorker.workerVersionUpdated", ({ versions }) => versions.forEach(({ versionId, status }) => workers.set(versionId, status)));
  await session.send("ServiceWorker.enable");
  await expect.poll(() => workers.size).toBeGreaterThan(0);

  return workers;
}

/**
 * @description
 * List the caches the browser keeps for the address of the site
 *
 * @param page - The page the editor is on
 * @returns The names of the caches
 */
async function readCaches(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>("caches.keys()");
}

test.describe("the editor as an app", () => {
  test.beforeEach(async () => {
    site = await serveSite(test.info().outputPath("site"));
  });

  test.afterEach(async () => {
    await site.close();
  });

  test("tells a browser what it is: a manifest that is served and read without a fault, with icons that load at the size they say", async ({ page }) => {
    await open(page);

    const href = await page.locator("link[rel=manifest]").getAttribute("href");
    const url = new URL(href ?? "", site.url).href;
    const response = await page.request.get(url);
    const manifest = await response.json() as IManifest;

    expect(response.ok()).toBe(true);
    expect(manifest).toMatchObject({
      id: "satd",
      name: "SATD",
      short_name: "SATD",
      start_url: ".",
      scope: ".",
      display: "standalone",
      background_color: "#161d2e",
      theme_color: "#161d2e",
      file_handlers: [{ action: ".", accept: { "application/json": [".json", ".tdp"], "text/plain": [".tds"] } }],
      launch_handler: { client_mode: "focus-existing" },
    });
    expect(manifest.description).toBe(await page.locator("meta[name=description]").getAttribute("content"));
    expect(manifest.icons.map(icon => [icon.sizes, icon.type, icon.purpose ?? "any"])).toEqual([
      ["192x192", "image/png", "any"],
      ["512x512", "image/png", "any"],
      ["512x512", "image/png", "maskable"],
    ]);

    for (const icon of manifest.icons) {
      const size = await page.evaluate<string>(`new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve(image.naturalWidth + "x" + image.naturalHeight);
        image.onerror = () => reject(new Error("The icon did not load"));
        image.src = ${JSON.stringify(new URL(icon.src, url).href)};
      })`);

      expect(size).toBe(icon.sizes);
    }

    // What the browser itself makes of the manifest: where the editor starts and what it covers, from wherever it is served.
    const session = await page.context().newCDPSession(page);
    const read = await session.send("Page.getAppManifest");

    expect(read.url).toBe(url);
    expect(read.errors).toEqual([]);
  });

  test("is kept by the browser on the first visit, which is said once and stated in the about section", async ({ page }) => {
    await open(page);
    await waitForWorker(page);

    await expect(toast(page, "SATD now works with no network")).toBeVisible();
    expect(await readCaches(page)).toHaveLength(1);

    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText(/^SATD works with no network\./)).toBeVisible();
    await closeSettings(page);

    await reload(page);
    await expect(saveStatus(page)).toHaveText("Saved");
    await expect(toast(page, "SATD now works with no network")).toHaveCount(0);
  });

  test.describe("in another language than English", () => {
    test.use({ locale: "de-DE" });

    test("speaks it with no network from the first visit on", async ({ page, context }) => {
      const canvas = page.locator("[data-slot=canvas]");

      await visitBefore(page);
      await page.goto(site.url);
      await expect(canvas).toBeVisible();
      await waitForWorker(page);
      await expect.poll(async () => page.evaluate<boolean>("caches.match(performance.getEntriesByType('resource').map(({ name }) => name).find(name => name.includes('/texts-de-')), { ignoreSearch: true }).then(found => found !== undefined)")).toBe(true);

      await context.setOffline(true);
      await site.close();
      await page.reload();
      await expect(canvas).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "de");
    });
  });

  test("works with no network once it is kept: the project that was open, the settings, a new TextDraw and a second project", async ({ page, context }) => {
    const failed: Array<string> = [];

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    await open(page);
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);
    await waitForWorker(page);

    // No network, and no server either: whatever the editor asks for from here on is answered by what the browser kept, or by nothing.
    await context.setOffline(true);
    await site.close();
    page.on("requestfailed", request => failed.push(request.url()));
    await reload(page);

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    expect(await page.evaluate<boolean>("document.fonts.ready.then(() => document.fonts.check('12px \"Inter Variable\"'))")).toBe(true);

    // Nothing says that there is no network, since nothing needs one.
    await expect(page.getByText(/network|offline/i)).toHaveCount(0);

    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText(/^SATD works with no network\./)).toBeVisible();

    // What the editor is made with of others is a file the browser keeps with it.
    const [notices] = await Promise.all([context.waitForEvent("page"), dialog.getByRole("link", { name: "Third-party notices" }).click()]);

    await expect(notices.getByText(/@base-ui\/react \d/)).toBeVisible();
    await notices.close();

    // A link to the web is the one thing that needs a network. Asked for, it opens nothing and says why, once however often it is asked for.
    await dialog.getByRole("link", { name: "Repository" }).click();
    await expect(toast(page, "This opens on the web, and there is no network")).toBeVisible();
    await dialog.getByRole("link", { name: "MIT License" }).click();
    await expect(toast(page, "This opens on the web, and there is no network")).toHaveCount(1);
    expect(context.pages()).toHaveLength(1);
    await dialog.getByRole("tab", { name: "Shortcuts" }).click();
    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Undo$/ })).toBeVisible();
    await closeSettings(page);

    await addTextDraw(page, "Box");
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
    await waitUntilSaved(page);

    await beginProject(page);
    await addTextDraw(page, "Sprite");
    await renameDocument(page, "Menu");
    await waitUntilSaved(page);
    await openRecent(page, "Speedometer");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");

    // What is loaded the first time it is asked for is kept as well.
    await openText(page);
    await page.getByRole("button", { name: "Copy guide for AI chats" }).click();
    await expect(toast(page, "Copied the guide with the text of this screen. Paste it into an AI chat, and say what you want.")).toBeVisible();
    await openPawn(page);
    await command(page, "150%", /^Zoom: 150%/);
    await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("150%");
    await page.keyboard.press("ControlOrMeta+.");

    await reload(page);
    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(page.getByText(/network|offline/i)).toHaveCount(0);
    expect(failed).toEqual([]);
  });

  test("has a picture of San Andreas with no network once it was picked, and in the next version too", async ({ page, context }) => {
    test.skip(SCENES.length < 2, "This version comes with no two of them");

    const [first, second] = [SCENES[0]!, SCENES[1]!];
    const pick = async (name: string): Promise<void> => {
      await page.getByRole("group", { name: "Pictures" }).getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
    };

    await open(page);
    await waitForWorker(page);
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'picture', color: 255 })");
    await pick(first.title);
    await waitUntilSaved(page);
    expect(await page.evaluate<Array<string>>("caches.open('satd-pictures').then(cache => cache.keys()).then(keys => keys.map(key => new URL(key.url).pathname.split('/').pop()))")).toEqual([`${first.name}.webp`]);

    await site.publish("second");
    await reload(page);
    await expect(toast(page, "A new version of SATD is ready")).toBeVisible();
    await page.getByRole("button", { name: "Reload", exact: true }).click();
    await expect.poll(async () => readVersion(page)).toBe("second");

    await context.setOffline(true);
    await site.close();
    await reload(page);
    await pick(first.title);

    // The small pictures are there, and one that was never picked is said not to be.
    expect(await page.evaluate("[...document.querySelectorAll('[aria-label=\"Pictures\"] img')].every(image => image.naturalWidth === 192)")).toBe(true);
    await page.getByRole("button", { name: second.title, exact: true }).click();
    await expect(toast(page, `The picture of ${second.title} could not be loaded.`)).toBeVisible();
    await expect(page.getByRole("button", { name: first.title, exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("has the look that was chosen before anything of it is painted, with no network too", async ({ page, context }) => {
    // The look is read as the body of the page begins, before any script of the editor has run.
    await page.addInitScript(`new MutationObserver((_, observer) => {
      if (document.body !== null) {
        observer.disconnect();
        window.__first__ = [document.documentElement.dataset.look, document.querySelector("meta[name=theme-color]").content];
      }
    }).observe(document, { childList: true, subtree: true });`);
    await open(page);
    expect(await page.evaluate("window.__first__")).toEqual(["dark", "#161d2e"]);

    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("button", { name: "Light" }).click();
    await closeSettings(page);
    await waitForWorker(page);
    await context.setOffline(true);
    await site.close();
    await reload(page);

    expect(await page.evaluate("window.__first__")).toEqual(["light", "#f7f8fc"]);
    await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgb(247, 248, 252)");
  });

  test("keeps a new version beside the one that shows, says so once, and hands over only when it is asked to reload", async ({ page }) => {
    await open(page);
    await waitForWorker(page);
    await addTextDraw(page);
    await waitUntilSaved(page);

    await site.publish("second");
    await reload(page);

    const ready = toast(page, "A new version of SATD is ready");

    // The new version is kept, and the old one still shows: both have their files.
    await expect(ready).toHaveCount(1);
    expect(await readVersion(page)).toBeNull();
    expect(await readCaches(page)).toHaveLength(2);

    // Reloading the page the way a browser does hands nothing over.
    await reload(page);
    await expect(ready).toHaveCount(1);
    expect(await readVersion(page)).toBeNull();

    // What was just done is not lost to the reload that is asked for.
    await addTextDraw(page, "Box");

    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText("A new version is ready")).toBeVisible();
    await dialog.getByRole("button", { name: "Reload into the new version" }).click();

    await expect.poll(async () => readVersion(page)).toBe("second");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect.poll(async () => readCaches(page)).toHaveLength(1);
    await expect(ready).toHaveCount(0);
    await expect((await openSettings(page, "About")).getByText("A new version is ready")).toHaveCount(0);
  });

  test("does not hand over while another window is open, which would lose the files it has yet to load", async ({ page, context }) => {
    await open(page);
    await waitForWorker(page);

    const other = await context.newPage();

    await other.goto(site.url);
    await expect(other.getByRole("img", { name: "Game screen" })).toBeVisible();
    await site.publish("second");
    await reload(page);
    await toast(page, "A new version of SATD is ready").getByRole("button", { name: "Reload" }).click();

    const held = toast(page, "SATD is open in another tab or window. Close it there, then reload.");

    await expect(held).toBeVisible();
    expect(await readVersion(page)).toBeNull();
    expect(await readCaches(page)).toHaveLength(2);

    // The other window is still served the version it opened with.
    await reload(other);
    expect(await readVersion(other)).toBeNull();
    await other.close();

    // A toast that says something could not be done is announced as it comes, and hidden from what reads the page until it is focused.
    await held.getByRole("button", { name: "Reload", includeHidden: true }).click();
    await expect.poll(async () => readVersion(page)).toBe("second");
    await expect.poll(async () => readCaches(page)).toHaveLength(1);
  });

  test("keeps a new version waiting for a window that was reloaded past the worker too", async ({ page, context }) => {
    await open(page);
    await waitForWorker(page);

    // What a browser does for Shift and reload: everything is asked of the server, and no worker serves the page.
    const session = await context.newCDPSession(page);

    await Promise.all([page.waitForEvent("load"), session.send("Page.reload", { ignoreCache: true })]);
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await waitForWorker(page);

    // The editor looks for a new version as it opens, and a browser takes a look asked for meanwhile for the same one:
    // it would be told of the version that was served before. So the first look is waited for, and then the version is published.
    await look(page);
    await site.publish("second");
    await look(page);
    await expect(toast(page, "A new version of SATD is ready")).toBeVisible();

    // The files of the version that shows are still there, for what the window has yet to load.
    expect(await readCaches(page)).toHaveLength(2);
    expect(await page.evaluate<boolean>("navigator.serviceWorker.getRegistration().then(found => found.waiting !== null)")).toBe(true);
    expect(await readVersion(page)).toBeNull();
  });

  test("hands over by itself once its last window is closed, so that the editor opens in the new version", async ({ page, context }) => {
    await open(page);
    await waitForWorker(page);
    await addTextDraw(page);
    await waitUntilSaved(page);
    await site.publish("second");
    await reload(page);
    await expect(toast(page, "A new version of SATD is ready")).toBeVisible();

    // The browser takes a moment to hand over once no window is left, and a window that opens before it has is of the old version.
    // So an empty one waits for it, and the editor is opened there after that.
    const next = await context.newPage();
    const workers = await watchWorkers(next);

    expect([...workers.values()].toSorted()).toEqual(["activated", "installed"]);

    await page.close();
    await expect.poll(() => [...workers.values()].toSorted()).toEqual(["activated", "redundant"]);
    await open(next);

    expect(await readVersion(next)).toBe("second");
    await expect(next.getByRole("status")).toHaveText("1 TextDraw");
    await expect.poll(async () => readCaches(next)).toHaveLength(1);
    await expect(toast(next, "A new version of SATD is ready")).toHaveCount(0);
  });

  test("goes on as it was when the worker that is published is broken", async ({ page, context }) => {
    await open(page);
    await waitForWorker(page);
    await addTextDraw(page);
    await waitUntilSaved(page);

    await site.breakWorker();
    await reload(page);

    // The browser is made to look for the new worker again and seen to refuse it, so that what follows is known to come after.
    expect(await page.evaluate<string>("navigator.serviceWorker.getRegistration().then(found => found.update()).then(() => 'updated', error => error.name)")).not.toBe("updated");
    await expect(page.locator("[data-slot=toast]")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");

    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText(/^SATD works with no network\./)).toBeVisible();
    await expect(dialog.getByText("A new version is ready")).toHaveCount(0);
    await closeSettings(page);

    await context.setOffline(true);
    await site.close();
    await reload(page);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
  });

  test("works as a page all the same when its worker cannot be registered, and says so in the about section alone", async ({ page }) => {
    const errors: Array<Error> = [];

    page.on("pageerror", error => errors.push(error));
    await site.breakWorker();
    await open(page);
    await addTextDraw(page);
    await waitUntilSaved(page);

    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText("This browser did not keep the editor itself, so SATD opens only with a network.")).toBeVisible();
    await closeSettings(page);

    await reload(page);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    await expect(page.locator("[data-slot=toast]")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("is installed from the File menu, the about section or a shortcut of the user's own, only while the browser offers to", async ({ page }) => {
    await open(page);

    await page.getByRole("button", { name: "File", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: /^Save file as/ })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Install SATD" })).toHaveCount(0);
    await page.keyboard.press("Escape");

    // The browser offers to install as soon as the page has loaded, which is before the editor shows,
    // and offers again each time the user turns it down, as Chromium does.
    // The user counts as asked once the next offer is made, so that none is still to come after the test saw the count.
    await page.addInitScript(`(() => {
      const offer = () => window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt: async () => {
          setTimeout(() => {
            offer();
            window.__asked__ = (window.__asked__ ?? 0) + 1;
          });

          return { outcome: "dismissed" };
        },
      }));

      window.addEventListener("load", offer);
    })()`);
    await reload(page);

    await pickFromMenu(page, "Install SATD");
    await expect.poll(async () => page.evaluate<number>("window.__asked__")).toBe(1);

    const dialog = await openSettings(page, "About");

    await dialog.getByRole("button", { name: "Install SATD" }).click();
    await expect.poll(async () => page.evaluate<number>("window.__asked__")).toBe(2);

    await dialog.getByRole("tab", { name: "Shortcuts" }).click();
    await recordShortcut(page, "Add a shortcut to Install SATD", "Alt+Shift+i");
    await closeSettings(page);
    await page.keyboard.press("Alt+Shift+i");
    await expect.poll(async () => page.evaluate<number>("window.__asked__")).toBe(3);

    // Once the editor is installed there is nothing left to offer, anywhere.
    await page.evaluate("window.dispatchEvent(new Event('appinstalled'))");
    await page.getByRole("button", { name: "File", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: /^Save file as/ })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Install SATD" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect((await openSettings(page, "About")).getByRole("button", { name: "Install SATD" })).toHaveCount(0);
  });

  test("opens each of the project files it is launched with on a tab of its own, and goes to the ones that are open already", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("speedometer.satd.json");

    // The browser hands the launches of an installed app to the page through a queue. This one is the test's, to launch the editor with.
    await page.addInitScript(`Object.defineProperty(window, "launchQueue", { configurable: true, value: { setConsumer: (consumer) => { window.__launch__ = consumer; } } });`);
    await withoutFilePickers(page);
    await open(page);
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    await download.saveAs(path);
    await beginProject(page);
    await expect(onTab(page)).toHaveText("Untitled");
    await tab(page, "Speedometer").click({ button: "middle" });
    await expect(page.locator("[data-tab]")).toHaveCount(1);

    /**
     * @description
     * Launch the editor with files, the way a browser tells the page
     *
     * @param files - What each file is called and what it holds
     * @returns A promise that settles once the page was told
     */
    const launch = async (...files: ReadonlyArray<readonly [name: string, text: string]>): Promise<void> => page.evaluate(`window.__launch__({
      files: ${JSON.stringify(files)}.map(([name, text]) => ({ kind: "file", name, getFile: async () => new File([text], name) })),
    })`);
    const other = (name: string): string => JSON.stringify({ version: 1, document: { version: 1, name, textdraws: [] }, editor: {} });

    await launch(["speedometer.satd.json", await readFile(path, "utf8")], ["menu.satd.json", other("Menu")]);
    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw(, 1 selected)?$/);
    await expect(saveStatus(page)).toHaveText("Saved to speedometer.satd.json");
    await expect.poll(async () => readTabs(page)).toEqual(["Speedometer", "Menu"]);

    // The project now has something its file does not, which is no reason to ask as another opens beside it.
    await addTextDraw(page, "Box");
    await launch(["radar.satd.json", other("Radar")]);
    await expect(onTab(page)).toHaveText("Radar");
    expect(await readTabs(page)).toEqual(["Speedometer", "Menu", "Radar"]);
    await launch(["menu.satd.json", other("Menu")]);
    await expect(onTab(page)).toHaveText("Menu");
    expect(await readTabs(page)).toEqual(["Speedometer", "Menu", "Radar"]);
    await tab(page, "Speedometer").click();
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
    await expect(saveStatus(page)).toHaveText("speedometer.satd.json has unsaved changes");
  });
});
