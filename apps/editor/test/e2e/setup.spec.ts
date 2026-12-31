import type { Page } from "@playwright/test";

import type { IScene } from "../../src/core/types/scene.type.ts";
import type { IEditorSettings, IHudSettings } from "../../src/core/types/settings.type.ts";

import { expect, test } from "@playwright/test";
import { createDocument, createTextDraw } from "@satd/model";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, setTextDraws } from "./helpers/document.helper.ts";
import { paste } from "./helpers/keyboard.helper.ts";
import { menuRow, openMenu } from "./helpers/menu.helper.ts";
import { onTab, openEditor, readTabs } from "./helpers/project.helper.ts";
import { NEVER_VISITED, setupDialog, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * Read what the settings say of new things, and of what the game shows
 *
 * @param page - The page the editor is on
 * @returns The settings of the editor, and those of the HUD
 */
async function readSettings(page: Page): Promise<{ readonly editor: IEditorSettings; readonly hud: IHudSettings }> {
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
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      await expect(dialog.getByRole("button", { pressed: true })).toHaveText(["open.mp", "Auto", ...SCENES.length > 0 ? [""] : []]);
      await expect(dialog.getByRole("switch", { checked: true })).toHaveCount(0);

      // The notice of the stage says the same as it is about to, and waits.
      await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);
      await page.keyboard.press("Enter");
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
      await expect(page.getByRole("note", { name: "Outline view" })).toBeVisible();
    });

    test("asks once: not on the next visit, not in a window that is opened meanwhile, and again where the window is reloaded in the middle", async ({ page, context }) => {
      const dialog = await visitFirst(page);
      const other = await context.newPage();

      await openEditor(other);
      await expect(other.getByRole("dialog")).toHaveCount(0);
      await other.close();

      await dialog.getByRole("button", { name: "SA-MP" }).click();
      await page.reload();
      await expect(dialog.getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

      await page.reload();
      await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
      await expect(dialog).toHaveCount(0);
      expect((await readSettings(page)).editor.server).toBe("samp");

      const next = await context.newPage();

      await openEditor(next);
      await expect(next.getByRole("dialog")).toHaveCount(0);
    });

    test("has every choice in force at once, with the editor behind it to see it on, and the project still one nobody touched", async ({ page }) => {
      const dialog = await visitFirst(page);
      const panel = page.locator("aside");
      const theme = dialog.getByRole("group", { name: "Theme" });

      await dialog.getByRole("button", { name: "SA-MP" }).click();
      await theme.getByRole("button", { name: "Light" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-look", "light");
      await expect(theme.getByRole("button", { name: "Light" })).toBeFocused();

      if (SCENES.length > 0) {
        const [{ name, title }] = SCENES as readonly [IScene];
        const [response] = await Promise.all([page.waitForResponse(`**/backgrounds/${name}.webp`), dialog.getByRole("button", { name: title, exact: true }).click()]);

        expect(response.ok()).toBe(true);
        // The project behind starts again with it, and the focus stays where it was.
        await expect(dialog.getByRole("button", { name: title, exact: true })).toBeFocused();
        await expect(panel.locator("[aria-label=Background]").first()).toHaveText("Picture");
      }

      await dialog.getByRole("switch", { name: "HUD" }).click();
      await dialog.getByText("Chat", { exact: true }).click();

      for (const [part, isOn] of [["Map", true], ["Wanted stars", true], ["Chat", true], ["Kill list", false]] as const) {
        await expect(panel.locator(`[role=switch][aria-label="${part}"]`)).toHaveAttribute("aria-checked", String(isOn));
      }

      const { editor, hud } = await readSettings(page);

      expect(editor).toMatchObject({ server: "samp", theme: "light", scene: SCENES[0]?.name ?? null });
      expect(hud.parts).toEqual({ map: true, health: true, money: true, weapon: true, clock: true, stars: true, chat: true, kills: false });

      await dialog.getByRole("button", { name: "Skip" }).click();
      await expect(dialog).toHaveCount(0);
      expect(await countProjects(page)).toEqual({ kept: 0, tabs: 1 });
      expect(await page.evaluate("window.__SATD__.document.getState().history.past.length")).toBe(0);
      await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
      await openPawn(page);
      await expect(page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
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
      await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);
      await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    });

    test("lets the command menu over it, and is over once something is done from there", async ({ page }) => {
      const dialog = await visitFirst(page);

      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      expect(await isAsking(page)).toBe(true);

      await openMenu(page);
      await page.keyboard.type("about satd");
      await menuRow(page, /^About/).first().click();
      await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
      await expect(dialog).toHaveCount(0);
      expect(await isAsking(page)).toBe(false);

      await page.keyboard.press("Escape");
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
        await dialog.getByRole("button", { name: SCENES[0]!.title, exact: true }).click();
        await expect.poll(async () => (await readSettings(page)).editor.scene).toBe(SCENES[0]!.name);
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
      await openEditor(page);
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

      const arrival = next.waitForResponse(/\/assets\/SetupView-/).catch(() => null);

      await arrival;
      await expect.poll(async () => isAsking(next)).toBe(false);
      await expect(next.getByRole("dialog")).toHaveCount(0);
    });
  });

  test("is not there for whoever used the editor before, whatever of it their browser keeps", async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await isAsking(page)).toBe(false);
  });
});
