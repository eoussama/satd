import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openText } from "./helpers/code.helper.ts";
import { addTextDraw, layer, readTextDraws } from "./helpers/document.helper.ts";
import { command, menuField, openMenu } from "./helpers/menu.helper.ts";
import { openEditor, openRecent, pickFromDocumentMenu, readTabs, renameDocument, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";



/**
 * @description
 * Open projects beside the one there is, each with as many texts as it is further from the first
 *
 * @param page - The page the editor is on
 * @param names - What to call the projects, of which the first is the one there is
 * @returns A promise that settles once they are open, with the last one on
 */
async function openProjects(page: Page, ...names: ReadonlyArray<string>): Promise<void> {
  for (const [index, name] of names.entries()) {
    if (index > 0) {
      await pickFromDocumentMenu(page, /^New project/);
    }

    for (let count = 0; count <= index; count++) {
      await addTextDraw(page, "Text");
    }

    await renameDocument(page, name);
  }
}

/**
 * @description
 * Read what the tab that is on says its project is called
 *
 * @param page - The page the editor is on
 * @returns The name
 */
async function readOn(page: Page): Promise<string | null> {
  return page.locator("[data-tab][aria-selected=true] [data-slot=tab-name]").textContent();
}

test.describe("the tabs of the open projects", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 700 }]) {
    test(`are not there with one project, and take nothing of the game's screen once there are two, in a window of ${viewport.width} by ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openEditor(page);
      await addTextDraw(page, "Text");
      await expect(page.locator("[data-area=tabs]")).toHaveCount(0);

      const zoom = page.getByRole("textbox", { name: "Zoom" });
      const before = await zoom.inputValue();
      const canvas = page.locator("[data-slot=canvas]");
      const alone = await canvas.boundingBox();
      const camera = await readCamera(page);

      await pickFromDocumentMenu(page, /^New project/);
      await expect(page.locator("[data-tab]")).toHaveCount(2);
      await expect(zoom).toHaveValue(before);
      expect((alone?.height ?? 0) - ((await canvas.boundingBox())?.height ?? 0)).toBe(33);

      await tab(page, "Untitled").click();
      await expect(zoom).toHaveValue(before);

      await tab(page, "Untitled 2").click({ button: "middle" });
      await expect(page.locator("[data-area=tabs]")).toHaveCount(0);
      expect(await canvas.boundingBox()).toEqual(alone);
      await expect.poll(async () => readCamera(page)).toEqual(camera);
    });
  }

  test("each have the project as it was left: its history, what is selected, the camera, and undo never reaches into another", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await tab(page, "First").click();
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();
    await layer(page, "TextDraw1").click();
    await page.mouse.move(640, 420);
    await page.mouse.wheel(90, 60);
    await page.waitForTimeout(300);

    const camera = await readCamera(page);

    await tab(page, "Second").click();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
    expect(await readCamera(page)).not.toEqual(camera);

    // Two texts and a name were given to this one, and not a step more is there to undo.
    for (let step = 0; step < 6; step++) {
      await page.keyboard.press("ControlOrMeta+z");
    }

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();

    await tab(page, "First").click();
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    expect(await readCamera(page)).toEqual(camera);
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("keep the text with its caret and what was typed in it", async ({ page }) => {
    await openProjects(page, "First", "Second");
    const field = await openText(page);

    await expect(field).toContainText("TextDraw2");
    await tab(page, "First").click();
    await expect(field).not.toContainText("TextDraw2");
    await field.click();
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.type("logo { }");
    await tab(page, "Second").click();
    await expect(field).not.toContainText("logo");
    await tab(page, "First").click();
    await expect(field).toContainText("logo { }");
    await field.focus();
    await page.keyboard.type(" // here");
    await expect(field).toContainText("logo { } // here");
  });

  test("take what was copied on another", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await tab(page, "First").click();
    await page.keyboard.press("ControlOrMeta+v");

    await expect(page.getByRole("status")).toHaveText("3 TextDraws, 2 selected");
    expect((await readTextDraws(page)).map(({ name }) => name)).toEqual(["TextDraw1", "TextDraw2", "TextDraw3"]);
  });

  test("are gone to and not opened twice, and an empty project nobody touched gives its own to what is opened", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await openRecent(page, "First");
    expect(await readTabs(page)).toEqual(["First", "Second"]);

    await pickFromDocumentMenu(page, "Duplicate");
    await expect(page.getByRole("button", { name: "Document First copy" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "First copy", "Second"]);

    await waitUntilSaved(page);
    await tab(page, "First copy").click({ button: "middle" });
    await pickFromDocumentMenu(page, /^New project/);
    expect(await readTabs(page)).toEqual(["First", "Second", "Untitled"]);
    await openRecent(page, "First copy");
    expect(await readTabs(page)).toEqual(["First", "Second", "First copy"]);
  });

  test("are closed by the cross and the middle button, opened again in their place with their history, and leave an empty project at last", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await tab(page, "Second").hover();
    await tab(page, "Second").locator("[data-tab-close]").click();
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Third"]);
    expect(await readOn(page)).toBe("Third");

    await pickFromDocumentMenu(page, /^Reopen closed project/);
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);

    for (const name of ["Third", "First"]) {
      await tab(page, name).click({ button: "middle" });
      await expect(tab(page, name)).toHaveCount(0);
    }

    await pickFromDocumentMenu(page, /^Close project/);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await page.getByRole("button", { name: /^Document/ }).click();
    await expect(page.getByRole("menuitem", { name: /^Close project/ })).toBeDisabled();
  });

  test("are there again after a reload, in their order, and each is only read as it is gone to", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await waitUntilSaved(page);
    await tab(page, "Second").click();
    await page.reload();
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();

    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
    expect(await page.evaluate("window.__SATD__.tabs.getState().tabs.map(tab => tab.work)")).toEqual([null, null, null]);

    await tab(page, "Third").click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    expect(await page.evaluate("window.__SATD__.tabs.getState().tabs.map(tab => tab.work !== null)")).toEqual([false, true, false]);

    // One that was closed before a reload is opened again as well.
    await tab(page, "First").click({ button: "middle" });
    await expect(tab(page, "First")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Document Third" })).toBeVisible();
    await page.keyboard.press("Alt+Shift+z");
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
  });

  test("are gone through, closed and opened again from the keyboard, wherever the focus is but in a field", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await page.keyboard.press("Alt+Shift+ArrowRight");
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();
    await page.keyboard.press("Alt+Shift+ArrowLeft");
    await expect(page.getByRole("button", { name: "Document Third" })).toBeVisible();
    await page.keyboard.press("Alt+Shift+Digit2");
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    await page.keyboard.press("Alt+Shift+Digit9");
    await expect(page.getByRole("button", { name: "Document Third" })).toBeVisible();
    await page.keyboard.press("Alt+Shift+w");
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "Second"]);
    await page.keyboard.press("Alt+Shift+z");
    await expect(page.getByRole("button", { name: "Document Third" })).toBeVisible();

    // Two that were closed are both there for two presses, however quick they are.
    await page.keyboard.press("Alt+Shift+w");
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Second"]);
    await page.keyboard.press("Alt+Shift+w");
    await expect.poll(async () => readTabs(page)).toEqual(["First"]);
    await page.keyboard.press("Alt+Shift+z");
    await page.keyboard.press("Alt+Shift+z");
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Second", "Third"]);
  });

  test("are dragged elsewhere, and put back with Escape", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");

    const from = (await tab(page, "First").boundingBox())!;
    const to = (await tab(page, "Third").boundingBox())!;

    await page.mouse.move(from.x + 40, from.y + 16);
    await page.mouse.down();
    await page.mouse.move(from.x + 90, from.y + 16, { steps: 4 });
    await page.mouse.move(to.x + 60, to.y + 16, { steps: 6 });
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);

    await page.mouse.move(from.x + 40, from.y + 16);
    await page.mouse.down();
    await page.mouse.move(from.x + 90, from.y + 16, { steps: 4 });
    await page.mouse.move(to.x + 60, to.y + 16, { steps: 6 });
    await page.mouse.up();
    expect(await readTabs(page)).toEqual(["Second", "Third", "First"]);
    await expect(page.locator("[data-slot=tab-name]")).toHaveText(["Second", "Third", "First"]);
    expect(await readOn(page)).toBe("First");
  });

  test("rename the project on a double click, and give the keys to the canvas once the name is there", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await tab(page, "First").dblclick();
    await expect(page.getByRole("textbox", { name: "Document name" })).toBeFocused();
    await page.keyboard.type("Speedometer");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("button", { name: "Document Speedometer" })).toBeVisible();
    expect(await readOn(page)).toBe("Speedometer");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    // The key takes up the tool for texts, and the next one puts a text on the canvas.
    await page.keyboard.press("t");
    await expect(page.locator("[data-slot=tool-status]")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
  });

  test("shrink to a limit and scroll then, with the one that is on always in view", async ({ page }) => {
    const names = Array.from({ length: 12 }, (_, index) => `Project ${index + 1}`);

    await page.setViewportSize({ width: 1024, height: 700 });

    for (const [index, name] of names.entries()) {
      if (index > 0) {
        await pickFromDocumentMenu(page, /^New project/);
      }

      await renameDocument(page, name);
    }

    const strip = page.locator("[data-slot=tab-scroller]");

    await expect(page.locator("[data-tab]")).toHaveCount(12);
    await expect(tab(page, "Project 12")).toBeInViewport({ ratio: 1 });
    expect((await tab(page, "Project 12").boundingBox())?.width).toBeCloseTo(104, 0);

    // The strip is scrolled away from it with a wheel that only turns up and down.
    await strip.hover();
    await page.mouse.wheel(0, -4000);
    await expect.poll(async () => strip.evaluate(element => element.scrollLeft)).toBe(0);

    const { x = 0, width = 0 } = await strip.boundingBox() ?? {};
    const on = (await tab(page, "Project 12").boundingBox())!;

    expect(on.x + on.width).toBeCloseTo(x + width, 0);

    await page.keyboard.press("Alt+Shift+Digit6");
    await expect(page.getByRole("button", { name: "Document Project 6" })).toBeVisible();

    const { x: left } = (await tab(page, "Project 6").boundingBox())!;

    expect(left).toBeGreaterThanOrEqual(x);
    expect(left + 104).toBeLessThanOrEqual(x + width + 1);
    await expect(page.getByRole("button", { name: "New project" })).toBeInViewport({ ratio: 1 });
  });

  test("have all of the one that is on in view where there is hardly room for one, with the cross that closes it, and break a long name in its tip", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await renameDocument(page, "W".repeat(120));
    await page.setViewportSize({ width: 640, height: 700 });

    const on = page.locator("[data-tab][aria-selected=true]");
    const cross = on.locator("[data-tab-close]");

    await expect(cross).toBeInViewport({ ratio: 1 });
    await on.hover({ position: { x: 20, y: 16 } });

    const tip = page.locator("[data-slot=tooltip-content]").filter({ hasText: "WWW" });

    await expect(tip).toBeVisible();
    expect(await tip.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);

    await cross.click();
    await expect.poll(async () => readTabs(page)).toEqual(["First"]);
  });

  test("are listed first by the command menu, which does all that is done with them", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await openMenu(page);
    await expect(page.getByRole("listbox").getByRole("option").first()).toHaveText(/^First.*Open, 1 TextDraw/);
    await menuField(page).press("Enter");
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();

    await command(page, "move tab right", /^Move tab right/);
    expect(await readTabs(page)).toEqual(["Second", "First", "Third"]);
    await command(page, "close other tabs", /^Close other projects/);
    await expect.poll(async () => readTabs(page)).toEqual(["First"]);
  });

  test("say on the tab as well that another window took the project, whose window can go on with the others", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await waitUntilSaved(page);

    const other = await page.context().newPage();

    await other.goto("/");
    await expect(other.getByRole("alertdialog", { name: "Second is open in another window" })).toBeVisible();
    await other.getByRole("button", { name: "Go on here" }).click();

    const notice = page.getByRole("alertdialog", { name: "Second is open in another window now" });

    await expect(notice).toBeVisible();
    await expect(page.getByRole("tab", { name: "Second, open in another window" })).toBeVisible();
    await expect(page.locator("[data-slot=canvas]").locator("xpath=ancestor-or-self::*[@inert]")).toHaveCount(1);

    // The others are at hand, by the pointer and by the keys, and this one says where it is each time it is gone to.
    await tab(page, "First").click();
    await expect(notice).toHaveCount(0);
    await addTextDraw(page, "Box");
    await page.keyboard.press("Alt+Shift+ArrowRight");
    await expect(notice).toBeVisible();
    await expect(notice.getByRole("button", { name: "Go on here" })).toBeFocused();
    await page.keyboard.press("Alt+Shift+ArrowLeft");
    await expect(notice).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();

    await tab(page, "Second").click();
    await notice.getByRole("button", { name: "Close tab" }).click();
    await expect(page.locator("[data-area=tabs]")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
  });

  test("go with the project they are of when it is deleted, and are back in their place when that is undone", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await waitUntilSaved(page);
    await tab(page, "Second").click();
    await pickFromDocumentMenu(page, "Delete");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("button", { name: "Document Third" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "Third"]);

    await toast(page, "Deleted Second").getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
  });
});
