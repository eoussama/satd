import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openText } from "./helpers/code.helper.ts";
import { addTextDraw, layer, readTextDraws } from "./helpers/document.helper.ts";
import { command, menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { onTab, openEditor, openRecent, pickFromMenu, readTabs, renameDocument, saveStatus, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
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
      await pickFromMenu(page, /^New project/);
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

/**
 * @description
 * Pick an item of the menu of a tab
 *
 * @param page - The page the editor is on
 * @param name - What the project of the tab is called
 * @param item - What the item says
 * @returns A promise that settles once it is picked and the menu is gone
 */
async function pickFromTab(page: Page, name: string, item: string): Promise<void> {
  await tab(page, name).click({ button: "right" });
  await page.getByRole("menuitem", { name: item, exact: true }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/**
 * @description
 * Drag a tab onto another one with the mouse, past the middle of it
 *
 * @param page - The page the editor is on
 * @param name - What the project of the tab is called
 * @param onto - What the project of the other one is called
 * @returns A promise that settles once it is let go of
 */
async function dragTab(page: Page, name: string, onto: string): Promise<void> {
  const from = (await tab(page, name).boundingBox())!;
  const to = (await tab(page, onto).boundingBox())!;
  const isBack = to.x < from.x;

  await page.mouse.move(from.x + 14, from.y + 16);
  await page.mouse.down();
  await page.mouse.move(isBack ? to.x + 16 : to.x + to.width - from.width + 12, from.y + 20, { steps: 8 });
  await page.mouse.up();
}

test.describe("the tabs of the open projects", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 700 }]) {
    test(`are there with one project as with two, and take nothing of the canvas as another comes, in a window of ${viewport.width} by ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openEditor(page);
      await addTextDraw(page, "Text");
      await expect(page.locator("[data-tab]")).toHaveCount(1);
      await expect(onTab(page)).toHaveText("Untitled");

      const zoom = page.getByRole("textbox", { name: "Zoom" });
      const before = await zoom.inputValue();
      const canvas = page.locator("[data-slot=canvas]");
      const alone = await canvas.boundingBox();
      const camera = await readCamera(page);

      await pickFromMenu(page, /^New project/);
      await expect(page.locator("[data-tab]")).toHaveCount(2);
      await expect(zoom).toHaveValue(before);
      expect(await canvas.boundingBox()).toEqual(alone);

      await tab(page, "Untitled").click();
      await expect(zoom).toHaveValue(before);

      await tab(page, "Untitled 2").click({ button: "middle" });
      await expect(page.locator("[data-tab]")).toHaveCount(1);
      expect(await canvas.boundingBox()).toEqual(alone);
      await expect.poll(async () => readCamera(page)).toEqual(camera);
    });
  }

  test("each have the project as it was left: its history, what is selected, the camera, and undo never reaches into another", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await tab(page, "First").click();
    await expect(onTab(page)).toHaveText("First");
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

    await pickFromMenu(page, "Duplicate project");
    await expect(onTab(page)).toHaveText("First copy");
    expect(await readTabs(page)).toEqual(["First", "First copy", "Second"]);

    await waitUntilSaved(page);
    await tab(page, "First copy").click({ button: "middle" });
    await pickFromMenu(page, /^New project/);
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

    await pickFromMenu(page, /^Reopen closed project/);
    await expect(onTab(page)).toHaveText("Second");
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);

    for (const name of ["Third", "First"]) {
      await tab(page, name).click({ button: "middle" });
      await expect(tab(page, name)).toHaveCount(0);
    }

    await pickFromMenu(page, /^Close project/);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await page.getByRole("button", { name: "File", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: /^Close project/ })).toBeDisabled();
  });

  test("are there again after a reload, in their order, and each is only read as it is gone to", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await waitUntilSaved(page);
    await tab(page, "Second").click();
    await page.reload();
    await expect(onTab(page)).toHaveText("Second");

    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
    expect(await page.evaluate("window.__SATD__.tabs.getState().tabs.map(tab => tab.work)")).toEqual([null, null, null]);

    await tab(page, "Third").click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    expect(await page.evaluate("window.__SATD__.tabs.getState().tabs.map(tab => tab.work !== null)")).toEqual([false, true, false]);

    // One that was closed before a reload is opened again as well.
    await tab(page, "First").click({ button: "middle" });
    await expect(tab(page, "First")).toHaveCount(0);
    await page.reload();
    await expect(onTab(page)).toHaveText("Third");
    await page.keyboard.press("Alt+Shift+z");
    await expect(onTab(page)).toHaveText("First");
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
  });

  test("are gone through, closed and opened again from the keyboard, wherever the focus is but in a field", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await page.keyboard.press("Alt+Shift+ArrowRight");
    await expect(onTab(page)).toHaveText("First");
    await page.keyboard.press("Alt+Shift+ArrowLeft");
    await expect(onTab(page)).toHaveText("Third");
    await page.keyboard.press("Alt+Shift+Digit2");
    await expect(onTab(page)).toHaveText("Second");
    await page.keyboard.press("Alt+Shift+Digit9");
    await expect(onTab(page)).toHaveText("Third");
    await page.keyboard.press("Alt+Shift+w");
    await expect(onTab(page)).toHaveText("Second");
    expect(await readTabs(page)).toEqual(["First", "Second"]);
    await page.keyboard.press("Alt+Shift+z");
    await expect(onTab(page)).toHaveText("Third");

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

    await expect(onTab(page)).toHaveText("Speedometer");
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
        await pickFromMenu(page, /^New project/);
      }

      await renameDocument(page, name);
    }

    const strip = page.locator("[data-slot=tab-scroller]");

    await expect(page.locator("[data-tab]")).toHaveCount(12);
    await expect(tab(page, "Project 12")).toBeInViewport({ ratio: 1 });
    expect((await tab(page, "Project 12").boundingBox())?.width).toBeCloseTo(80, 0);

    // The strip is scrolled away from it with a wheel that only turns up and down.
    await strip.hover();
    await page.mouse.wheel(0, -4000);
    await expect.poll(async () => strip.evaluate(element => element.scrollLeft)).toBe(0);

    const { x = 0, width = 0 } = await strip.boundingBox() ?? {};
    const on = (await tab(page, "Project 12").boundingBox())!;

    expect(on.x + on.width).toBeCloseTo(x + width, 0);

    // The name of one that is not on has the room of its cross, and gives it back under the pointer, with the tab as wide as it was.
    const first = tab(page, "Project 1");
    const isWhole = async (): Promise<boolean> => first.locator("[data-slot=tab-name]").evaluate(name => name.scrollWidth <= name.clientWidth);

    await page.mouse.move(700, 500);
    expect(await isWhole()).toBe(true);
    await first.hover();
    await expect(first.locator("[data-tab-close]")).toBeInViewport({ ratio: 1 });
    expect(await isWhole()).toBe(false);
    expect((await first.boundingBox())!.width).toBeCloseTo(80, 0);

    await page.keyboard.press("Alt+Shift+Digit6");
    await expect(onTab(page)).toHaveText("Project 6");

    const { x: left } = (await tab(page, "Project 6").boundingBox())!;

    expect(left).toBeGreaterThanOrEqual(x);
    expect(left + 80).toBeLessThanOrEqual(x + width + 1);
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
    await expect(onTab(page)).toHaveText("First");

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
    await expect(onTab(page)).toHaveText("First");

    await tab(page, "Second").click();
    await notice.getByRole("button", { name: "Close tab" }).click();
    await expect(page.locator("[data-tab]")).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
  });

  test("go with the project they are of when it is deleted, and are back in their place when that is undone", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await waitUntilSaved(page);
    await tab(page, "Second").click();
    await pickFromMenu(page, "Delete project");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(onTab(page)).toHaveText("Third");
    expect(await readTabs(page)).toEqual(["First", "Third"]);

    await toast(page, "Deleted Second").getByRole("button", { name: "Undo" }).click();
    await expect(onTab(page)).toHaveText("Second");
    expect(await readTabs(page)).toEqual(["First", "Second", "Third"]);
  });

  test("are pinned from their menu, stand first with a pin then, also after a reload, and stay until they are unpinned", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third");
    await pickFromTab(page, "Third", "Pin");
    await pickFromTab(page, "First", "Pin");

    expect(await readTabs(page)).toEqual(["Third", "First", "Second"]);
    await expect(tab(page, "Third").locator("[data-slot=tab-pin]")).toBeVisible();
    await expect(tab(page, "Third").locator("[data-tab-close]")).toHaveCount(0);

    // Neither the middle button nor the shortcut closes one.
    await tab(page, "Third").click({ button: "middle" });
    await tab(page, "Third").click();
    await page.keyboard.press("Alt+Shift+w");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("status")).toBeVisible();

    expect(await readTabs(page)).toEqual(["Third", "First", "Second"]);
    await expect(page.locator("[data-tab][data-pinned]")).toHaveCount(2);

    await pickFromTab(page, "Third", "Unpin");
    expect(await readTabs(page)).toEqual(["First", "Third", "Second"]);
    await tab(page, "Third").locator("[data-tab-close]").click();
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Second"]);
  });

  test("keep the menu of a right click open on a page too busy to hear of the button coming up at once", async ({ page }) => {
    await openProjects(page, "First", "Second");
    await page.evaluate(`window.addEventListener("contextmenu", () => requestAnimationFrame(() => {
      const end = performance.now() + 900;

      while (performance.now() < end) {}
    }), { once: true })`);
    await tab(page, "Second").click({ button: "right" });
    await page.waitForTimeout(300);
    await expect(page.getByRole("menuitem", { name: "Pin", exact: true })).toBeVisible();

    // Held for longer than that and let go of beside the menu it goes, as the menus of a system do.
    await page.keyboard.press("Escape");

    const { x, y } = (await tab(page, "Second").boundingBox())!;

    await page.mouse.move(x + 20, y + 16);
    await page.mouse.down({ button: "right" });
    await expect(page.getByRole("menu")).toBeVisible();
    await page.waitForTimeout(700);
    await page.mouse.move(x + 20, y + 500, { steps: 4 });
    await page.mouse.up({ button: "right" });
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("are dragged to another place, one that is not pinned never before one that is", async ({ page }) => {
    await openProjects(page, "First", "A second project", "Third", "Fourth");
    await pickFromTab(page, "First", "Pin");

    await dragTab(page, "Fourth", "A second project");
    expect(await readTabs(page)).toEqual(["First", "Fourth", "A second project", "Third"]);

    await dragTab(page, "Third", "First");
    expect(await readTabs(page)).toEqual(["First", "Third", "Fourth", "A second project"]);

    await dragTab(page, "First", "A second project");
    expect(await readTabs(page)).toEqual(["First", "Third", "Fourth", "A second project"]);
  });

  test("are closed to the left, to the right and but for one from the menu of a tab, and the pinned ones stay", async ({ page }) => {
    await openProjects(page, "First", "Second", "Third", "Fourth", "Fifth");
    await pickFromTab(page, "First", "Pin");

    await pickFromTab(page, "Third", "Close all to the left");
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Third", "Fourth", "Fifth"]);

    await pickFromTab(page, "Fourth", "Close all to the right");
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Third", "Fourth"]);

    await pickFromTab(page, "Third", "Close all others");
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Third"]);

    // What there is nothing for says why where everything is looked for.
    await openMenu(page);
    await page.keyboard.type("close projects to the left");
    await expect(menuRow(page, /^Close projects to the left/)).toContainText("They are pinned");
  });

  test("are closed all at once where nothing is lost by it, and one whose file is behind stays", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await openProjects(page, "First", "Second", "Third");
    await tab(page, "Second").click();
    await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);
    await addTextDraw(page, "Box");
    await expect(saveStatus(page)).toHaveText(/has unsaved changes/);

    await pickFromTab(page, "First", "Close all saved");
    await expect.poll(async () => readTabs(page)).toEqual(["Second"]);
    await expect(page.getByRole("alertdialog")).toHaveCount(0);

    // Each is back with what undoes a close, the last one first.
    await page.keyboard.press("Alt+Shift+z");
    await expect(onTab(page)).toHaveText("First");
  });
});
