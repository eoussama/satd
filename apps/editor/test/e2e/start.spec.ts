import type { Locator, Page } from "@playwright/test";

import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { createTextDraw } from "@satd/model";

import { expectAccessible } from "./helpers/access.helper.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { onTab, openEditor, pickFromMenu, readTabs, renameDocument, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { beginEmpty, beginProject, startPage } from "./helpers/start.helper.ts";



/**
 * @description
 * Find a template of the start page
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns Its tile
 */
function template(page: Page, name: string): Locator {
  return page.locator("[data-slot=template-tile]").filter({ hasText: name });
}

/**
 * @description
 * Open what the user saved, on a start page of a tab of its own
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it shows
 */
async function openSaved(page: Page): Promise<void> {
  await pickFromMenu(page, /^New project/);
  await startPage(page).getByRole("button", { name: "Saved" }).click();
}

/**
 * @description
 * Open the menu of something saved, and click an item of it
 *
 * @param page - The page the editor is on, with what was saved
 * @param name - What it is called
 * @param item - The item
 * @returns A promise that settles once it is clicked
 */
async function pick(page: Page, name: string, item: string): Promise<void> {
  await page.getByRole("button", { name: `More of ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test.describe("the start page", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("is what a new tab shows, begins an empty project with Enter, and is there after a reload", async ({ page }) => {
    await addTextDraw(page);
    await pickFromMenu(page, /^New project/);
    await expect(onTab(page)).toHaveText("Start");
    await expect(page.locator("[data-tab]")).toHaveCount(2);

    await page.reload();
    await expect(startPage(page)).toBeVisible();
    await beginEmpty(page);
    await expect(onTab(page)).toHaveText("Untitled 2");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("gives way to whatever is pasted", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await addTextDraw(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+c");
    await pickFromMenu(page, /^New project/);
    await expect(startPage(page)).toBeVisible();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(startPage(page)).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
  });

  test("goes on with a project that was edited before, and to the tab of one that is open", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Radar");
    await waitUntilSaved(page);
    await beginProject(page);
    await addTextDraw(page);
    await renameDocument(page, "Menu");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^Close project/);
    await pickFromMenu(page, /^New project/);

    const recent = page.locator("[data-slot=recent-project]");

    await expect(recent).toHaveCount(2);
    await expect(recent.filter({ hasText: "Radar" })).toContainText("Open now");
    await recent.filter({ hasText: "Menu" }).click();
    await expect(onTab(page)).toHaveText("Menu");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    expect(await readTabs(page)).toEqual(["Radar", "Menu"]);
  });

  test("begins a project with a template, in the color that is picked and with the code a gamemode calls", async ({ page }) => {
    await pickFromMenu(page, /^New project/);
    await template(page, "Login").click();

    const dialog = page.getByRole("dialog", { name: "Login" });

    await expect(dialog.getByRole("img")).toHaveJSProperty("complete", true);
    await dialog.getByRole("group", { name: "Color" }).getByRole("button").nth(1).click();
    await dialog.getByLabel("Name").fill("Welcome");
    await dialog.getByRole("button", { name: "SA-MP" }).click();
    await dialog.getByRole("button", { name: "Use this template" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(onTab(page)).toHaveText("Welcome");
    expect((await readTextDraws(page)).length).toBe(39);
    await waitUntilSaved(page);
    await expect(await openPawn(page)).toContainText("#define TD_COLOR_ACCENT 0x8B6CF0FF");
    await expect(page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");

    // All of it is there after a reload, as of any project.
    await page.reload();
    await expect(onTab(page)).toHaveText("Welcome");
    expect((await readTextDraws(page)).length).toBe(39);
  });

  test("has every template, each of which opens without a fault", async ({ page }) => {
    const faults: Array<string> = [];

    page.on("pageerror", error => faults.push(error.message));
    await pickFromMenu(page, /^New project/);

    const names = await page.locator("[data-slot=template-tile] .font-medium").allInnerTexts();

    expect(names).toHaveLength(8);

    for (const [index, name] of names.entries()) {
      await template(page, name).click();
      await page.getByRole("button", { name: "Use this template" }).click();
      await expect(onTab(page)).toHaveText(name);
      await expect(page.locator("[data-tab]")).toHaveCount(index + 1);
      await pickFromMenu(page, /^New project/);
    }

    expect(faults).toEqual([]);
  });

  test("is as good without a mouse and for a screen reader, in both looks", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await pickFromMenu(page, /^New project/);
    await expect(template(page, "Phone")).toBeVisible();
    await expectAccessible(page, "the start page");
    await template(page, "Shop").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Shop" })).toBeVisible();
    await expectAccessible(page, "a template");
    await page.keyboard.press("Escape");
    await expect(template(page, "Shop")).toBeFocused();
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await expectAccessible(page, "the start page in the light look");
  });

  for (const [width, height] of [[390, 844], [320, 256]] as const) {
    test(`fits in a window of ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.getByRole("button", { name: "New project" }).first().click();
      await expect(startPage(page)).toBeVisible();
      await expect(template(page, "Phone")).toBeAttached();
      expect(await startPage(page).evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);

      await template(page, "Inventory").click();

      const use = page.getByRole("button", { name: "Use this template" });

      await use.scrollIntoViewIfNeeded();
      await expect(use).toBeInViewport({ ratio: 1 });
      expect(await page.getByRole("dialog").evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);
    });
  }
});

test.describe("what the user saved", () => {
  test.beforeEach(async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("says how something comes to be there while nothing is", async ({ page }) => {
    await openSaved(page);
    await expect(startPage(page).getByText("Nothing is saved yet")).toBeVisible();
    await expectAccessible(page, "the page with nothing saved");
  });

  test("has the templates of one's own, which begin projects, are renamed, saved to a file and deleted", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Talk");
    await pickFromMenu(page, /^Save as a template/);
    await expect(toast(page, "Talk is a template now.")).toBeVisible();

    // What is done with the project later is none of the template's.
    await addTextDraw(page, "Box");
    await openSaved(page);
    await expect(page.locator("[data-slot=saved-template]")).toContainText("1 TextDraw");
    await expectAccessible(page, "what was saved");
    await pick(page, "Talk", "Rename");
    await page.getByRole("textbox", { name: "Name of the template" }).fill("Mechanic");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "More of Mechanic" })).toBeFocused();

    const [download] = await Promise.all([page.waitForEvent("download"), pick(page, "Mechanic", "Save to a file")]);

    expect(download.suggestedFilename()).toBe("Mechanic.satd.json");
    expect(JSON.parse(await readFile(await download.path(), "utf8"))).toMatchObject({ document: { name: "Mechanic" } });

    await page.getByRole("button", { name: "Begin with Mechanic" }).click();
    await expect(onTab(page)).toHaveText("Mechanic");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    expect(await readTabs(page)).toEqual(["Talk", "Mechanic"]);

    await openSaved(page);
    await pick(page, "Mechanic", "Delete");
    await page.getByRole("alertdialog", { name: "Delete Mechanic?" }).getByRole("button", { name: "Delete" }).click();
    await expect(startPage(page).getByText("Nothing is saved yet")).toBeVisible();
    // The project that began with it stays.
    await expect(page.locator("[data-tab]")).toHaveText(["Talk", "Mechanic", "Start"]);
  });

  test("is there after a reload, and in no list of projects", async ({ page }) => {
    await setTextDraws(page, [createTextDraw({ id: "a", name: "Sign" })]);
    await renameDocument(page, "Talk");
    await pickFromMenu(page, /^Save as a template/);
    await expect(toast(page, "Talk is a template now.")).toBeVisible();
    await waitUntilSaved(page);
    await page.reload();
    await pickFromMenu(page, /^New project/);
    await expect(page.locator("[data-slot=recent-project]")).toHaveCount(1);
    await startPage(page).getByRole("button", { name: "Saved" }).click();
    await expect(page.locator("[data-slot=saved-template]")).toHaveCount(1);
  });
});
