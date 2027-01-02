import type { Locator, Page } from "@playwright/test";

import type { IScene } from "../../src/core/types/scene.type.ts";

import { rm } from "node:fs/promises";
import { join } from "node:path";

import { expect, test } from "@playwright/test";
import { createDocument, createTextDraw } from "@satd/model";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { buildGameFiles } from "../../src/test/game.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, setTextDraws } from "./helpers/document.helper.ts";
import { dropFolder, giveDirectoryPicker, playGame, removeFolder, viewStatus, writeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { paste } from "./helpers/keyboard.helper.ts";
import { readText } from "./helpers/language.helper.ts";
import { command, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { onTab, openEditor, openSettings, readTabs, toast } from "./helpers/project.helper.ts";
import { beginEmpty, beginProject, startPage } from "./helpers/start.helper.ts";
import { goToStep, NEVER_VISITED, setupDialog, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * Have the browser be one without a directory picker, as Firefox and Safari are
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on is without it
 */
async function withoutDirectoryPicker(page: Page): Promise<void> {
  await page.addInitScript("Object.defineProperty(window, 'showDirectoryPicker', { value: undefined, configurable: true })");
}

/**
 * @description
 * What a test reads of the settings
 */
interface IReadSettings {

  /**
   * @description
   * How the canvas behaves
   */
  readonly canvas: { readonly wheel: string };

  /**
   * @description
   * What new things start with
   */
  readonly editor: { readonly background: { readonly kind: string; readonly scene?: string }; readonly server: string };

  /**
   * @description
   * What the game shows
   */
  readonly hud: { readonly client: string; readonly parts: Readonly<Record<string, boolean>> };
}

/**
 * @description
 * Read what the settings say
 *
 * @param page - The page the editor is on
 * @returns The settings
 */
async function readSettings(page: Page): Promise<IReadSettings> {
  return page.evaluate("window.__SATD__.settings.getState().settings");
}

/**
 * @description
 * Read what the browser and the window have of the projects
 *
 * @param page - The page the editor is on
 * @returns How many projects the browser keeps, and how many tabs there are
 */
async function countProjects(page: Page): Promise<{ readonly kept: number; readonly tabs: number }> {
  return page.evaluate("({ kept: window.__SATD__.project.getState().projects.length, tabs: window.__SATD__.tabs.getState().tabs.length })");
}

/**
 * @description
 * Read whether a reload of the window would ask again
 *
 * @param page - The page the editor is on
 * @returns True if it would, false otherwise
 */
async function isAsking(page: Page): Promise<boolean> {
  return page.evaluate("sessionStorage.getItem('satd.setup') !== null");
}

test.describe("the setup", () => {
  test.describe("on the very first use", () => {
    test.use({ storageState: NEVER_VISITED });

    test("is there with the first the editor shows, filled in, with the focus on what goes on", async ({ page }) => {
      // Whether it is there is looked at in the first frame that has the editor.
      await page.addInitScript(`(() => {
        const watch = new MutationObserver(() => {
          if (document.querySelector("header") !== null) {
            watch.disconnect();
            requestAnimationFrame(() => {
              window.__first__ = document.querySelector("[role=dialog] h2")?.textContent ?? "nothing";
            });
          }
        });

        watch.observe(document, { childList: true, subtree: true });
      })()`);

      const dialog = await visitFirst(page);

      expect(await page.evaluate("window.__first__")).toBe("Set up SATD");
      await expect(dialog).toHaveAccessibleDescription("It is filled in already, and you can change all of it later.");
      await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
      await expect(dialog.getByRole("button", { name: "Editor" })).toHaveAttribute("aria-current", "step");
      await expect(dialog.getByRole("button", { pressed: true })).toHaveText(["Auto", "Pans"]);
      expect(await dialog.getByRole("switch", { checked: true }).evaluateAll(switches => switches.map(item => item.getAttribute("aria-label")))).toEqual(["Rulers", "Snapping"]);

      await goToStep(page, "Game");
      await expect(dialog.getByRole("button", { pressed: true })).toHaveCount(2);
      await expect(dialog.getByRole("button", { name: "open.mp", pressed: true })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Black", pressed: true })).toBeVisible();
      await expect(dialog.getByRole("switch", { checked: true })).toHaveCount(0);
      await expect(dialog.getByRole("combobox", { name: "Client" })).toHaveText("SA-MP 0.3.7");

      // The notice of the stage says the same as it is about to, and waits.
      await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await beginEmpty(page);
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
      await expect(page.getByRole("note", { name: "Outline view" })).toBeVisible();
    });

    test("asks once: not on the next visit, not in a window that is opened meanwhile, and again where the window is reloaded in the middle", async ({ page, context }) => {
      const dialog = await visitFirst(page);
      const other = await context.newPage();

      await openEditor(other);
      await expect(other.getByRole("dialog")).toHaveCount(0);
      await other.close();

      await goToStep(page, "Game");
      await dialog.getByRole("button", { name: "SA-MP" }).click();
      await page.reload();
      // It shows its first step again, with what was chosen.
      await expect(page.getByRole("dialog", { name: "Set up SATD" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(dialog.getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");

      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(startPage(page)).toBeVisible();

      await page.reload();
      await expect(startPage(page)).toBeVisible();
      await expect(dialog).toHaveCount(0);
      expect((await readSettings(page)).editor.server).toBe("samp");

      const next = await context.newPage();

      await next.goto("/");
      await expect(startPage(next)).toBeVisible();
      await expect(next.getByRole("dialog")).toHaveCount(0);
    });

    test("has every choice in force at once, with the editor behind it to see it on, and the project still one nobody touched", async ({ page }) => {
      const dialog = await visitFirst(page);
      const panel = page.locator("aside");
      const theme = dialog.getByRole("group", { name: "Theme" });

      await theme.getByRole("button", { name: "Light" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-look", "light");
      await expect(theme.getByRole("button", { name: "Light" })).toBeFocused();

      await dialog.getByRole("button", { name: "Zooms" }).click();
      await dialog.getByRole("switch", { name: "Rulers" }).click();
      await dialog.getByText("Grid", { exact: true }).click();
      await expect(panel.locator("[role=switch][aria-label=Grid], [role=switch][aria-label='Show the grid']").first()).toHaveAttribute("aria-checked", "true");

      await dialog.getByRole("button", { name: "Next" }).click();
      await dialog.getByRole("button", { name: "SA-MP" }).click();
      await dialog.getByRole("button", { name: "Checkerboard" }).click();
      // The project behind begins with it, and the focus stays where it was.
      await expect(dialog.getByRole("button", { name: "Checkerboard" })).toBeFocused();
      await expect(panel.locator("[aria-label=Background]").first()).toHaveText("Checkerboard");

      if (SCENES.length > 0) {
        const [{ name, title }] = SCENES as readonly [IScene];
        const [response] = await Promise.all([page.waitForResponse(`**/backgrounds/${name}.webp`), dialog.getByRole("button", { name: title, exact: true }).click()]);

        expect(response.ok()).toBe(true);
        await expect(dialog.getByRole("button", { name: title, exact: true })).toBeFocused();
        await expect(panel.locator("[aria-label=Background]").first()).toHaveText("Picture");
      }

      await dialog.getByRole("switch", { name: "HUD" }).click();
      await dialog.getByText("Chat", { exact: true }).click();
      await dialog.getByRole("combobox", { name: "Client" }).click();
      await page.getByRole("option", { name: "Map stretched" }).click();
      await expect(dialog.getByRole("group", { name: "Client" })).toHaveAccessibleDescription("The game alone, 0.3.7-R1 and R2, or /hudscalefix off.");

      for (const [part, isOn] of [["Map", true], ["Wanted stars", true], ["Chat", true], ["Kill list", false]] as const) {
        await expect(panel.locator(`[role=switch][aria-label="${part}"]`)).toHaveAttribute("aria-checked", String(isOn));
      }

      const { canvas, editor, hud } = await readSettings(page);

      expect(canvas.wheel).toBe("zoom");
      expect(editor).toMatchObject({ server: "samp", theme: "light", background: SCENES.length > 0 ? { kind: "picture", scene: SCENES[0]?.name } : { kind: "checkerboard" } });
      expect(hud).toMatchObject({ client: "stretched", parts: { map: true, health: true, money: true, weapon: true, clock: true, stars: true, chat: true, kills: false } });

      await dialog.getByRole("button", { name: "Skip" }).click();
      await expect(dialog).toHaveCount(0);
      // So does the one that is begun on the start page then.
      await beginEmpty(page);
      expect(await countProjects(page)).toEqual({ kept: 0, tabs: 1 });
      expect(await page.evaluate("window.__SATD__.document.getState().history.past.length")).toBe(0);
      expect(await page.evaluate("(({ grid, rulers, snapping }) => ({ grid, rulers, snapping }))(window.__SATD__.view.getState().options)")).toEqual({ grid: true, rulers: false, snapping: true });
      await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
      await openPawn(page);
      await expect(page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
    });

    test("has its steps on top, each to be gone to at any time, with those behind checked and all as tall as each other", async ({ page }) => {
      const dialog = await visitFirst(page);
      const steps = dialog.getByRole("list", { name: "Steps of the setup" });
      const heights: Array<number> = [];

      for (const [name, title] of [["Assets", "Your game's assets"], ["Editor", "Set up SATD"], ["Game", "Your game's screen"]] as const) {
        await steps.getByRole("button", { name }).click();
        await expect(page.getByRole("dialog", { name: title })).toBeVisible();
        await expect(steps.getByRole("button", { name })).toHaveAttribute("aria-current", "step");
        await expect(steps.locator("[aria-current]")).toHaveCount(1);
        heights.push((await dialog.boundingBox())!.height);
      }

      expect(new Set(heights).size).toBe(1);
      expect(heights[0]).toBe(580);
      await expect(steps.locator("svg")).toHaveCount(1);
      await expect(page.locator("[data-slot=announcer]")).toContainText("Your game's screen, step 2 of 3");

      // Nothing of a step is out of its room at the size it is made for, whichever client is explained at the end of this one.
      for (const client of ["SA-MP 0.3.DL", "Map stretched", "SA-MP 0.3.7"]) {
        await dialog.getByRole("combobox", { name: "Client" }).click();
        await page.getByRole("option", { name: client }).click();
        await expect(dialog.getByRole("combobox", { name: "Client" })).toHaveText(client);
        expect(await dialog.locator("[data-slot=setup-body]").evaluate(body => body.scrollHeight - body.clientHeight), client).toBe(0);
      }
    });

    test("has only the marks of the other steps in a window as narrow as a phone, each with its name as a tooltip", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await visitFirst(page);

      const steps = page.getByRole("list", { name: "Steps of the setup" });

      expect((await steps.getByRole("button", { name: "Assets" }).boundingBox())!.width).toBeLessThan(40);
      expect((await steps.getByRole("button", { name: "Editor" }).boundingBox())!.width).toBeGreaterThan(60);
      await steps.getByRole("button", { name: "Assets" }).hover();
      await expect(page.locator("[data-slot=tooltip-content]", { hasText: "Assets" })).toBeVisible();

      // Where the names are there, a tooltip would only say them again.
      await page.setViewportSize({ width: 1280, height: 720 });
      await steps.getByRole("button", { name: "Game" }).hover();
      await page.waitForTimeout(800);
      await expect(page.locator("[data-slot=tooltip-content]").filter({ visible: true })).toHaveCount(0);
    });

    test.describe("in Arabic", () => {
      test.use({ locale: "ar" });

      test("is laid out from right to left as well, with the knob of each switch in it", async ({ page }) => {
        await page.goto("/");

        const dialog = page.getByRole("dialog");
        // The files of the game have its name in theirs, and come after it.
        const readX = async (key: string): Promise<number> => (await dialog.getByRole("button", { name: await readText("ar", key) }).first().boundingBox())?.x ?? 0;

        await expect(dialog).toBeVisible();
        expect(await readX("common.editor")).toBeGreaterThan(await readX("common.game"));
        expect(await readX("setup.skip")).toBeGreaterThan(await readX("setup.next"));

        for (const key of ["common.rulers", "common.grid", "common.snapping"]) {
          const track = dialog.getByRole("switch", { name: await readText("ar", key) });
          const readBoxes = async (): Promise<ReadonlyArray<number>> => track.evaluate((element) => {
            const outer = element.getBoundingClientRect();
            const inner = element.firstElementChild?.getBoundingClientRect() ?? outer;

            return [inner.left - outer.left, outer.right - inner.right];
          });

          // It is at the end that is left where it is on, and slides there.
          const [near, far] = await track.isChecked() ? [0, 1] : [1, 0];

          await expect.poll(async () => (await readBoxes())[near]).toBeLessThan(3);
          expect((await readBoxes())[near]).toBeGreaterThan(0);
          expect((await readBoxes())[far]).toBeGreaterThan(10);
        }
      });
    });

    test("opens the picker of a color under its tile, which Escape closes alone, and lays the project over it as it is dragged", async ({ page }) => {
      const dialog = await visitFirst(page);

      await goToStep(page, "Game");
      await dialog.getByRole("button", { name: "Color", exact: true }).click();

      const area = page.getByRole("slider", { name: "Saturation and brightness" });
      const box = (await area.boundingBox())!;

      await expect(area).toBeFocused();
      await page.mouse.move(box.x + 10, box.y + 10);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 1, box.y + 1, { steps: 10 });

      const dragged = await page.evaluate("window.__SATD__.view.getState().background");

      await page.mouse.up();
      expect(dragged).toMatchObject({ kind: "color" });
      expect((await readSettings(page)).editor.background).toEqual(dragged);

      await page.keyboard.press("Escape");
      await expect(area).toHaveCount(0);
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Color", exact: true })).toBeFocused();

      // A list that is open is closed alone as well.
      await dialog.getByRole("combobox", { name: "Client" }).click();
      await expect(page.getByRole("option", { name: "Map stretched" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("option")).toHaveCount(0);
      await expect(dialog).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      expect(await countProjects(page)).toEqual({ kept: 0, tabs: 1 });
    });

    test("is not lost to a click beside it, and keeps letters, shortcuts of the canvas and a paste from the project", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);

      const dialog = await visitFirst(page);

      await page.mouse.click(60, 500);
      await page.mouse.click(1000, 700);
      await expect(dialog).toBeVisible();

      await page.keyboard.type("tb");
      await paste(page, "text Hello { }");
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("ControlOrMeta+z");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Skip" }).click();
      await beginEmpty(page);
      await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);
      await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    });

    test("lets the command menu over it, and is over once something is done from there", async ({ page }) => {
      const dialog = await visitFirst(page);

      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
      expect(await isAsking(page)).toBe(true);

      await openMenu(page);
      await page.keyboard.type("about satd");
      await menuRow(page, /^About/).first().click();
      await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
      await expect(dialog).toHaveCount(0);
      expect(await isAsking(page)).toBe(false);

      // The start page is behind what was opened, and has the keys after it.
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await beginEmpty(page);
      await page.reload();
      await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("stays over a project file that is dropped on it, which opens behind it and keeps its own background", async ({ page }) => {
      const dialog = await visitFirst(page);
      const project = { version: 1, document: createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "a", name: "Sign" })] }), editor: {} };

      await page.evaluate(`(() => {
        const transfer = new DataTransfer();

        transfer.items.add(new File([${JSON.stringify(JSON.stringify(project))}], "Shop.satd.json", { type: "application/json" }));
        window.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
      })()`);

      await expect(onTab(page)).toHaveText("Shop");
      expect(await readTabs(page)).toEqual(["Shop"]);
      await expect(dialog).toBeVisible();

      if (SCENES.length > 0) {
        await goToStep(page, "Game");
        await dialog.getByRole("button", { name: SCENES[0]!.title, exact: true }).click();
        await expect.poll(async () => (await readSettings(page)).editor.background.scene).toBe(SCENES[0]!.name);
      }

      expect(await page.evaluate("window.__SATD__.view.getState().background.kind")).toBe("black");
      await page.reload();
      await expect(dialog).toBeVisible();
      await expect(onTab(page)).toHaveText("Shop");
    });

    test("is not there for a browser that keeps nothing, which would be asked each time", async ({ page }) => {
      await page.addInitScript(`
        for (const name of ["localStorage", "sessionStorage"]) {
          Object.defineProperty(window, name, { get() { throw new DOMException("The operation is insecure.", "SecurityError"); } });
        }
      `);
      await page.goto("/");
      await beginEmpty(page);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await addTextDraw(page);
      await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    });

    test("comes later where its own file takes long, unless somebody is at work by then", async ({ page, context }) => {
      await context.route(/\/assets\/SetupView-[^/]+\.js$/, async (route) => {
        await new Promise(resolve => setTimeout(resolve, 3000));
        await route.continue();
      });

      await openEditor(page);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(setupDialog(page)).toBeVisible();
      await page.keyboard.press("Escape");

      await page.evaluate("localStorage.clear(); indexedDB.deleteDatabase('satd')");

      const next = await context.newPage();

      await next.addInitScript("if (sessionStorage.length === 0) localStorage.clear()");
      await openEditor(next);
      await setTextDraws(next, [createTextDraw({ id: "a", name: "Sign" })]);
      // The window asks until its file is there, and then no more.
      await expect.poll(async () => isAsking(next), { timeout: 20_000 }).toBe(false);
      await expect(next.getByRole("dialog")).toHaveCount(0);
    });
  });

  test.describe("the game's files", () => {
    test.use({ storageState: NEVER_VISITED });

    let folder: string;

    test.beforeAll(async () => {
      folder = await writeGameFolder();
    });

    test.afterAll(async () => removeFolder(folder));

    /**
     * @description
     * Read what the toasts say
     *
     * @param page - The page the editor is on
     * @returns The toasts
     */
    const toasts = (page: Page): Locator => page.locator("[data-slot=toast]");

    test("are asked for at the last step, are read there, and are what the editor draws with from then on", async ({ page }) => {
      await withoutDirectoryPicker(page);

      const dialog = await visitFirst(page);

      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog", { name: "Your game's screen" })).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog", { name: "Your game's assets" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();
      await expect(dialog.getByText("The browser may ask to confirm an upload.", { exact: false })).toBeVisible();
      await expect(page.locator("[data-slot=announcer]")).toContainText("Your game's assets, step 3 of 3");
      // What is told lies outside the dialog, and is heard all the same.
      expect(await page.locator("[data-slot=announcer]").evaluate(element => element.closest("[inert], [aria-hidden=true]") === null)).toBe(true);

      await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(folder);
      await expect(dialog.getByText("SATD draws with your game now")).toBeVisible();
      await expect(dialog.locator("[data-slot=game-summary]")).toHaveText(/^Read from GTA San Andreas just now\. 5 files, .+, kept in this browser\.$/);
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      await expect(viewStatus(page)).toHaveText(/^Game/);
      await expect(toasts(page)).toHaveCount(0);

      await page.keyboard.press("Enter");
      await expect(dialog).toHaveCount(0);
      await beginEmpty(page);
      await expect(page.locator("[data-area=tour]").getByRole("button", { name: "Next" })).toBeFocused();
    });

    test("are asked for with the folder input of a browser that has no picker", async ({ page }) => {
      await withoutDirectoryPicker(page);

      const dialog = await visitFirst(page);

      await goToStep(page, "Assets");
      await Promise.all([page.waitForEvent("filechooser"), dialog.getByRole("button", { name: "Choose folder" }).click()]);
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeVisible();
    });

    test("are picked with the picker of the browser where it has one, which says what that refuses", async ({ page }) => {
      const dialog = await visitFirst(page);

      await giveDirectoryPicker(page, buildGameFiles());
      await goToStep(page, "Assets");
      await expect(dialog.getByText("Chrome and Edge do not let you choose a folder under Program Files. Drop it here instead.")).toBeVisible();
      await dialog.getByRole("button", { name: "Choose folder" }).click();
      await expect(dialog.getByText("SATD draws with your game now")).toBeVisible();
      await dialog.getByRole("button", { name: "Done" }).click();
      await expect(dialog).toHaveCount(0);
    });

    test("can be left for later, and are not asked for by the notice of the stage again", async ({ page }) => {
      const dialog = await visitFirst(page);

      await dialog.getByRole("button", { name: "Next" }).click();
      await dialog.getByRole("button", { name: "Next" }).click();
      await dialog.getByRole("button", { name: "Back" }).click();
      await expect(dialog.getByRole("group", { name: "Server" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
      await dialog.getByRole("button", { name: "Next" }).click();
      await dialog.getByRole("button", { name: "Later" }).click();
      await expect(dialog).toHaveCount(0);
      await beginEmpty(page);
      await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);
      await expect(viewStatus(page)).toHaveText("Outline · no game files");

      await page.reload();
      await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
      await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);
    });

    test("are not passed over by a double click on what leads to them", async ({ page }) => {
      const dialog = await visitFirst(page);

      await dialog.getByRole("button", { name: "Next" }).dblclick();
      await page.mouse.move(5, 5);
      await expect(page.getByRole("dialog", { name: "Your game's screen" })).toBeVisible();
      // The next click is one of its own again.
      await page.waitForTimeout(700);
      await dialog.getByRole("button", { name: "Next" }).dblclick();
      await page.mouse.move(5, 5);
      await expect(page.getByRole("dialog", { name: "Your game's assets" })).toBeVisible();
      await page.waitForTimeout(700);
      await dialog.getByRole("button", { name: "Later" }).click();
      await expect(dialog).toHaveCount(0);
    });

    test("say what was wrong with a folder of other things, with one inside the right one and with an empty one, and take the right one in its place", async ({ page }) => {
      const files = buildGameFiles();
      const other = await writeFolder(new Map([["photo.txt", Uint8Array.from([1])]]), "Holiday");
      const deep = await writeFolder(new Map([...files].flatMap(([path, bytes]) => path.startsWith("models/") ? [[path.slice("models/".length), bytes] as const] : [])), "models");

      await withoutDirectoryPicker(page);

      const dialog = await visitFirst(page);
      const input = dialog.getByLabel("Game folder", { exact: true });

      await goToStep(page, "Assets");
      await input.setInputFiles(other);
      await expect(dialog.getByRole("alert")).toHaveText(/^Nothing the editor reads was found there\. Give it the folder that holds gta_sa\.exe/);
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();

      // An empty folder comes by a drop alone: the browser hands an input nothing of it.
      const empty = await writeFolder(new Map([[".nothing/x", new Uint8Array(0)]]), "Empty");

      await rm(join(empty, ".nothing"), { recursive: true });
      await input.setInputFiles(deep);
      await expect(dialog.getByRole("alert")).toHaveText(/^The fonts were not all/);
      await dropFolder(page, empty);
      await expect(dialog.getByRole("alert")).toHaveText(/^Nothing the editor reads was found there\./);
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();

      await input.setInputFiles(deep);
      await expect(dialog.getByRole("alert")).toHaveText("The fonts were not all in that folder. Give it the one that holds gta_sa.exe.");
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();
      await expect(dialog.getByRole("button", { name: "Later" })).toBeVisible();

      await input.setInputFiles(folder);
      await expect(dialog.getByText("SATD draws with your game now")).toBeVisible();
      await expect(dialog.getByRole("alert")).toHaveCount(0);
      // Nothing is left of the one that was not right.
      await expect(dialog.locator("[data-slot=game-summary]")).toHaveText(/^Read from GTA San Andreas just now\. 5 files/);
      await expect(toasts(page)).toHaveCount(0);
      await Promise.all([other, deep, empty].map(removeFolder));
    });

    test("are read wherever the folder is dropped, at any step, and the last shows it", async ({ page }) => {
      const dialog = await visitFirst(page);

      await dropFolder(page, folder, { x: 20, y: 20 });
      await expect(page.getByRole("dialog", { name: "Your game's assets" })).toBeVisible();
      await expect(dialog.getByText("SATD draws with your game now")).toBeVisible();
      // It is not asked for what it has.
      await expect(dialog.getByText("SATD ships no file of the game.", { exact: false })).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      await expect(toasts(page)).toHaveCount(0);

      await dialog.getByRole("button", { name: "Back" }).click();
      await expect(dialog.getByRole("group", { name: "Server" })).toBeVisible();
    });

    test("go on being read once they are left for later, and a toast says how that ended", async ({ page }) => {
      await withoutDirectoryPicker(page);

      const dialog = await visitFirst(page);

      await goToStep(page, "Assets");
      // A reading that takes its time, as that of a whole game does.
      await page.evaluate("window.__SATD__.game.getState().begin(); window.__SATD__.game.getState().advance({ done: 14, total: 38, path: 'models/txd/ld_card.txd' })");
      await expect(dialog.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Reading models/txd/ld_card.txd");
      await expect(dialog.getByText("14 of 38")).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Later" })).toBeFocused();

      await page.evaluate("window.__SATD__.game.setState({ reading: null })");

      const input = dialog.getByLabel("Game folder", { exact: true });

      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();
      // The setup is left in the very moment the reading begins.
      await page.evaluate("window.__SATD__.game.subscribe(({ reading }, before) => reading !== null && before.reading === null && setTimeout(() => window.__SATD__.dialog.getState().closeDialog()))");
      await input.setInputFiles(folder);
      await expect(toast(page, "Your game's files were read. The editor draws with them now.")).toBeVisible();
      await expect(dialog).toHaveCount(0);
      await beginEmpty(page);
      await expect(viewStatus(page)).toHaveText(/^Game/);
    });
  });

  test("is started again from the settings, over a project with work in it, which keeps its own, and is not followed by the tour", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);

    const before = await page.evaluate("JSON.stringify(window.__SATD__.document.getState().history)");
    const settings = await openSettings(page, "Editor");

    await settings.getByRole("button", { name: "Start the setup again" }).click();

    const dialog = setupDialog(page);

    await expect(dialog).toBeVisible();
    await expect(settings).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
    await page.keyboard.press("Enter");
    await dialog.getByRole("button", { name: "SA-MP" }).click();
    await dialog.getByRole("button", { name: "White" }).click();

    expect((await readSettings(page)).editor).toMatchObject({ server: "samp", background: { kind: "white" } });
    expect(await page.evaluate("window.__SATD__.view.getState().background.kind")).toBe("black");
    expect(await page.evaluate("JSON.stringify(window.__SATD__.document.getState().history)")).toBe(before);

    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Later" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("[data-area=tour]")).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    // It was asked for once: a reload does not ask again.
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // The next project has what was chosen.
    await beginProject(page);
    expect(await page.evaluate("window.__SATD__.view.getState().background.kind")).toBe("white");
    await openPawn(page);
    await expect(page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
  });

  test("is started again from the command menu, filled in with what is set, with the game that is known", async ({ page }) => {
    const folder = await writeGameFolder();

    await openEditor(page);
    await playGame(page, folder);
    await page.evaluate("window.__SATD__.settings.getState().setEditor({ server: 'samp', theme: 'light' })");
    await command(page, "wizard", /^Set up SATD again/);

    const dialog = setupDialog(page);

    await expect(dialog.getByRole("button", { pressed: true })).toHaveText(["Light", "Pans"]);
    await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Enter");
    await expect(dialog.getByText("SATD draws with your game now")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("[data-area=tour]")).toHaveCount(0);
    await removeFolder(folder);
  });

  test("is not there for whoever used the editor before, whatever of it their browser keeps", async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await isAsking(page)).toBe(false);
  });
});
