import type { Page } from "@playwright/test";
import type { IRect } from "@satd/viewport";

import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { openText } from "./helpers/code.helper.ts";
import { addTextDraw, layer, setTextDraws } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { activeRow, command, openMenu } from "./helpers/menu.helper.ts";
import { findScreen, readPixels } from "./helpers/pixels.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromDocumentMenu, recordShortcut } from "./helpers/project.helper.ts";
import { EVERYTHING } from "./helpers/reference.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



/**
 * @description
 * What a look is told by: what the root of the page says, the color of the bars, the one the browser gives its own bar,
 * and the one of the canvas around the game's screen
 */
interface ISeen {

  /**
   * @description
   * What the root of the page says
   */
  readonly look: string;

  /**
   * @description
   * The color of the top bar
   */
  readonly bars: string;

  /**
   * @description
   * The color the browser is told to give its own bar
   */
  readonly browser: string;

  /**
   * @description
   * The color of the canvas around the game's screen, as red, green and blue
   */
  readonly canvas: ReadonlyArray<number>;
}

const DARK: ISeen = { look: "dark", bars: "rgb(22, 29, 46)", browser: "#161d2e", canvas: [11, 15, 24] };
const LIGHT: ISeen = { look: "light", bars: "rgb(247, 248, 252)", browser: "#f7f8fc", canvas: [223, 227, 238] };

/**
 * @description
 * Read what the page looks like now
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with what tells the look
 */
async function see(page: Page): Promise<ISeen> {
  const pixels = await readPixels(page, "content", { x: 30, y: 30, width: 1, height: 1 });
  const [look, bars, browser] = await page.evaluate<[string, string, string]>(`[
    document.documentElement.dataset.look,
    getComputedStyle(document.querySelector("header")).backgroundColor,
    document.querySelector("meta[name=theme-color]").content,
  ]`);

  return { look, bars, browser, canvas: pixels.slice(0, 3) };
}

/**
 * @description
 * Choose a theme in the settings, and close them
 *
 * @param page - The page the editor is on
 * @param theme - What its button says
 * @returns A promise that settles once the settings are closed
 */
async function choose(page: Page, theme: "Auto" | "Dark" | "Light"): Promise<void> {
  const dialog = await openSettings(page, "Editor");

  await dialog.getByRole("group", { name: "Theme" }).getByRole("button", { name: theme }).click();
  await expect(dialog.getByRole("button", { name: theme })).toHaveAttribute("aria-pressed", "true");
  await closeSettings(page);
}

/**
 * @description
 * Find where the game's screen is in the window
 *
 * @param page - The page the editor is on, whose screen is black behind the TextDraws
 * @returns A promise that settles with the rectangle
 */
async function findClip(page: Page): Promise<IRect> {
  const stage = await readStage(page);
  const board = await findScreen(page, { x: Math.round(stage.width / 2), y: Math.round(stage.height / 2) });

  return { x: stage.x + board.x, y: stage.y + board.y, width: board.width, height: board.height };
}

test.describe("the theme", () => {
  test("goes by the system to begin with, and follows it while the editor is open", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openEditor(page);
    expect(await see(page)).toEqual(LIGHT);

    await page.emulateMedia({ colorScheme: "dark" });
    expect(await see(page)).toEqual(DARK);

    await page.emulateMedia({ colorScheme: "light" });
    expect(await see(page)).toEqual(LIGHT);

    const dialog = await openSettings(page, "Editor");

    await expect(dialog.getByRole("group", { name: "Theme" }).getByRole("button")).toHaveText(["Auto", "Dark", "Light"]);
    await expect(dialog.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");
  });

  test("is the one chosen in the settings from then on, whatever the system is, until Auto is chosen again", async ({ page }) => {
    await openEditor(page);
    await choose(page, "Light");
    expect(await see(page)).toEqual(LIGHT);

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await see(page)).toEqual(LIGHT);

    await page.emulateMedia({ colorScheme: "light" });
    await choose(page, "Dark");
    expect(await see(page)).toEqual(DARK);

    await choose(page, "Auto");
    expect(await see(page)).toEqual(LIGHT);
  });

  test("shows at once in every window of the editor", async ({ page, context }) => {
    const other = await context.newPage();

    await openEditor(page);
    await openEditor(other);
    expect(await see(other)).toEqual(DARK);

    await choose(page, "Light");
    await expect.poll(() => see(other)).toEqual(LIGHT);
  });

  test("shows in the other windows once it is chosen in the command menu, and not as it is gone through", async ({ page, context }) => {
    const other = await context.newPage();

    await openEditor(other);
    await openEditor(page);
    await other.evaluate("window.looks = []; new MutationObserver(() => window.looks.push(document.documentElement.dataset.look)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })");

    await openMenu(page);
    await page.keyboard.type("theme");
    await expect(activeRow(page)).toHaveAccessibleName(/^Theme/);
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => see(page)).toEqual(LIGHT);

    // What is set in the other window meanwhile is there after, and so is what is changed here.
    await other.keyboard.press("ControlOrMeta+Shift+2");
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => see(page)).toEqual(LIGHT);
    await page.keyboard.press("ControlOrMeta+Shift+1");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await expect.poll(() => see(page)).toEqual(DARK);
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
    await expect(other.getByRole("complementary", { name: "Layers" })).toBeHidden();
    expect(await other.evaluate("window.looks")).toEqual([]);

    await command(page, "theme light", /^Theme: Light/);
    await expect.poll(() => see(other)).toEqual(LIGHT);
  });

  test("is picked from the view menu, and with a shortcut of the user's own", async ({ page }) => {
    await openEditor(page);
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByRole("menuitem", { name: "Theme" }).click();
    await expect(page.getByRole("menuitemradio", { name: "Auto" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await see(page)).toEqual(LIGHT);

    await openSettings(page, "Shortcuts");
    await recordShortcut(page, "Add a shortcut to Dark theme", "Alt+Shift+d");
    await closeSettings(page);
    await page.keyboard.press("Alt+Shift+d");
    await expect.poll(() => see(page)).toEqual(DARK);
  });

  test("is there before the first script of the editor has run, the one that was chosen or the one of the system", async ({ page }) => {
    const readPage = async (): Promise<ReadonlyArray<string>> => page.evaluate<ReadonlyArray<string>>(`[
      getComputedStyle(document.body).backgroundColor,
      getComputedStyle(document.documentElement).colorScheme,
      document.querySelector("meta[name=theme-color]").content,
    ]`);

    await openEditor(page);
    await choose(page, "Light");

    // No script the page loads arrives. What is left is the page itself and its style sheet.
    await page.route(/\.js$/, route => route.abort());
    await page.reload();
    await expect(page.locator("header")).toHaveCount(0);
    expect(await readPage()).toEqual([LIGHT.bars, "light", LIGHT.browser]);

    await page.evaluate("localStorage.clear()");
    await page.reload();
    expect(await readPage()).toEqual([DARK.bars, "dark", DARK.browser]);

    await page.emulateMedia({ colorScheme: "light" });
    await page.reload();
    expect(await readPage()).toEqual([LIGHT.bars, "light", LIGHT.browser]);
  });

  test("has a soft edge around a field, and one as clear as a switch for somebody whose system asks for more contrast", async ({ page }) => {
    const readEdge = async (): Promise<string> => page.evaluate<string>("getComputedStyle(document.querySelector('aside input[aria-label=Name]')).borderTopColor");
    const readTrack = async (): Promise<string> => page.evaluate<string>("getComputedStyle(document.querySelector('aside [role=switch][aria-label=Grid]')).backgroundColor");

    await openEditor(page);

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme, contrast: "no-preference", reducedMotion: "reduce" });
      await expect.poll(async () => (await see(page)).look).toBe(colorScheme);
      expect(await readEdge()).not.toBe(await readTrack());

      await page.emulateMedia({ colorScheme, contrast: "more", reducedMotion: "reduce" });
      await expect.poll(readEdge).toBe(await readTrack());
    }
  });

  test("has a row that is selected in slate, with a violet line at its left, and the icon of each kind in its color", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [
      { name: "Title", text: "Score" },
      { name: "Panel", text: "_", useBox: true, textSize: { x: 200, y: 0 } },
      { name: "Logo", font: 4, text: "LD_SPAC:white", textSize: { x: 40, y: 40 } },
      { name: "Car", font: 5, textSize: { x: 60, y: 60 } },
    ]);
    await layer(page, "Title").click();
    await page.mouse.move(700, 400);

    // Each color is read beside what the page makes of the token it is to be.
    const read = async (): Promise<Array<ReadonlyArray<string>>> => page.evaluate<Array<ReadonlyArray<string>>>(`(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      const token = (name) => {
        probe.style.color = "var(--" + name + ")";

        return getComputedStyle(probe).color;
      };
      const row = getComputedStyle(document.querySelector("[role=treeitem][data-layer=Title]"));
      const icon = name => getComputedStyle(document.querySelector("[role=treeitem][data-layer=" + name + "] [data-kind]")).color;
      const line = " 2px 0px 0px 0px inset";
      const pairs = [
        [row.backgroundColor, token("selected")],
        [row.boxShadow.split(/, (?=rgb)/).find(shadow => shadow.endsWith(line)) ?? "", token("primary") + line],
        [icon("Title"), token("kind-text")],
        [icon("Panel"), token("kind-box")],
        [icon("Logo"), token("kind-sprite")],
        [icon("Car"), token("kind-preview")],
      ];

      probe.remove();

      return pairs;
    })()`);

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await expect.poll(async () => (await see(page)).look).toBe(colorScheme);

      const pairs = await read();

      expect(pairs.map(([seen]) => seen)).toEqual(pairs.map(([, meant]) => meant));
      expect(new Set(pairs.map(([seen]) => seen)).size).toBe(6);
    }
  });

  test("changes all at once, with nothing fading from one look to the other", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);
    await openText(page);

    // What fades says so as it begins to, and the page and the canvas are looked at in the first frame after the change.
    const [fades, bars, canvas] = await page.evaluate<[number, string, Array<number>]>(`(async () => {
      let fades = 0;

      document.addEventListener("transitionrun", () => fades++, true);
      window.__SATD__.settings.getState().setEditor({ theme: "light" });

      const seen = await new Promise(resolve => requestAnimationFrame(() => resolve([
        getComputedStyle(document.querySelector("header")).backgroundColor,
        Array.from(document.querySelector("canvas[data-layer=content]").getContext("2d").getImageData(30, 30, 1, 1).data.slice(0, 3)),
      ])));

      await new Promise(resolve => setTimeout(resolve, 300));

      return [fades, ...seen];
    })()`);

    expect([fades, bars, canvas]).toEqual([0, LIGHT.bars, LIGHT.canvas]);
  });
});

test.describe("what the game shows, in one look and in the other", () => {
  let game = "";

  test.beforeAll(async () => {
    game = await writeGameFolder();
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test("is the same to the last pixel on the canvas, in the game view and in outline", async ({ page }) => {
    await openEditor(page);
    await playGame(page, game);

    const clip = await findClip(page);

    await page.evaluate(`window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws: ${JSON.stringify(EVERYTHING)} }))`);
    await page.mouse.move(8, 8);

    for (const view of ["game", "outline"]) {
      const shots: Array<Buffer> = [];

      for (const theme of ["dark", "light"]) {
        await page.evaluate(`window.__SATD__.settings.getState().setEditor({ theme: "${theme}" })`);
        await expect.poll(async () => (await see(page)).look).toBe(theme);
        shots.push(await page.screenshot({ clip }));
      }

      expect(Buffer.compare(shots[0]!, shots[1]!), view).toBe(0);
      await page.keyboard.press("Shift+o");
    }
  });

  test("is exported as the same picture, the checkerboard behind it included, and its sprites are the same in the picker", async ({ page }) => {
    const files: Array<Buffer> = [];
    const thumbnails: Array<string> = [];

    await openEditor(page);
    await playGame(page, game);
    await setTextDraws(page, EVERYTHING);
    // The squares of the checkerboard are the one thing in the picture that comes of a token of the interface.
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: \"checkerboard\", color: 0 })");

    for (const theme of ["dark", "light"]) {
      await page.evaluate(`window.__SATD__.settings.getState().setEditor({ theme: "${theme}" })`);
      await pickFromDocumentMenu(page, /^Export as a picture/);

      const dialog = page.getByRole("dialog", { name: "Export as a picture" });

      await expect(dialog.getByRole("button", { name: "Download" })).toBeEnabled();

      const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);

      files.push(await readFile(await file.path()));
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      await addTextDraw(page, "Sprite");
      await page.getByRole("button", { name: "Pick a sprite" }).click();

      const picker = page.getByRole("dialog", { name: "Pick a sprite" });
      const tile = picker.getByRole("button", { name: "LD_TEST:chit 32 × 32" });

      await picker.getByRole("searchbox", { name: "Search sprites" }).fill("chit");
      await expect(tile).toBeVisible();
      await expect.poll(async () => page.evaluate<number>("document.querySelector('[role=dialog] canvas').width")).toBeGreaterThan(1);
      thumbnails.push(await page.evaluate<string>("document.querySelector('[role=dialog] canvas').toDataURL()"));
      await picker.getByRole("button", { name: "Close" }).click();
      await expect(picker).toBeHidden();
      await page.keyboard.press("ControlOrMeta+z");
    }

    expect(Buffer.compare(files[0]!, files[1]!)).toBe(0);
    expect(thumbnails[0]).toBe(thumbnails[1]);
  });
});
