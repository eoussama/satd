import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { addTextDraw } from "./helpers/document.helper.ts";
import { onTab } from "./helpers/project.helper.ts";



/**
 * @description
 * Open the field the document is renamed in, from the File menu
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the item of the menu is clicked
 */
async function startRenaming(page: Page): Promise<void> {
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Rename project" }).click();
}

test.describe("the document", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("is given a TextDraw from its menu, which is counted and selected", async ({ page }) => {
    await addTextDraw(page);

    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");

    await addTextDraw(page);
    await addTextDraw(page);

    await expect(page.getByRole("status")).toHaveText("3 TextDraws, 1 selected");
  });

  test("has a TextDraw undone and redone with the buttons of the top bar", async ({ page }) => {
    const undo = page.getByRole("button", { name: "Undo" });
    const redo = page.getByRole("button", { name: "Redo" });

    await addTextDraw(page);

    await expect(undo).toBeEnabled();
    await expect(redo).toBeDisabled();

    await undo.click();

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(undo).toBeDisabled();
    await expect(redo).toBeEnabled();

    await redo.click();

    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    await expect(undo).toBeEnabled();
    await expect(redo).toBeDisabled();
  });

  test("has a TextDraw undone and redone with the shortcuts", async ({ page }) => {
    await addTextDraw(page);
    await addTextDraw(page);

    await page.keyboard.press("ControlOrMeta+z");

    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");

    await page.keyboard.press("ControlOrMeta+Shift+z");

    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");

    await page.keyboard.press("ControlOrMeta+y");

    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
    await expect(page.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  test("says in the tooltip of undo which step it would take back", async ({ page }) => {
    await addTextDraw(page);
    await page.getByRole("button", { name: "Undo" }).hover();

    await expect(page.getByText(/^Undo Add text(Ctrl\+Z|⌘Z)$/)).toBeVisible();
  });

  test("has its TextDraws selected, duplicated and deleted with the shortcuts", async ({ page }) => {
    await addTextDraw(page);
    await addTextDraw(page);

    await page.keyboard.press("ControlOrMeta+a");

    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 2 selected");

    await page.keyboard.press("ControlOrMeta+d");

    await expect(page.getByRole("status")).toHaveText("4 TextDraws, 2 selected");

    await page.keyboard.press("Delete");

    await expect(page.getByRole("status")).toHaveText("2 TextDraws");

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Escape");

    await expect(page.getByRole("status")).toHaveText("2 TextDraws");

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");

    await page.keyboard.press("ControlOrMeta+z");

    // What an undo brings back is selected again, as it was when it was deleted.
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 2 selected");
  });

  test("is renamed in place, as a step that undo takes back", async ({ page }) => {
    await startRenaming(page);

    const field = page.getByRole("textbox", { name: "Document name" });

    await expect(field).toBeFocused();
    await expect(field).toHaveValue("Untitled");

    await page.keyboard.type("Speedometer");
    await page.keyboard.press("Enter");

    await expect(field).toBeHidden();
    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await expect(page.getByRole("menu")).toBeHidden();

    await page.getByRole("button", { name: "Undo" }).click();

    await expect(onTab(page)).toHaveText("Untitled");
  });

  test("is renamed from its menu whatever had the focus before the menu, which the menu would give it back to", async ({ page }) => {
    // Another menu is opened and closed from the keyboard, which leaves the focus on its button.
    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "View", exact: true })).toBeFocused();

    await startRenaming(page);

    const field = page.getByRole("textbox", { name: "Document name" });

    await expect(field).toBeFocused();

    await page.keyboard.type("Speedometer");
    await page.keyboard.press("Enter");

    await expect(onTab(page)).toHaveText("Speedometer");
  });

  test("keeps its name when renaming is given up with Escape, or leaves nothing typed", async ({ page }) => {
    await startRenaming(page);
    await page.keyboard.type("Speedometer");
    await page.keyboard.press("Escape");

    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await expect(onTab(page)).toHaveText("Untitled");

    await startRenaming(page);
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");

    await expect(onTab(page)).toHaveText("Untitled");
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  });

  test("is renamed when its field is left with a click elsewhere, where the focus stays", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Toggle properties panel" });

    await startRenaming(page);
    await page.keyboard.type("Fuel gauge");
    await page.getByRole("img", { name: "Game screen" }).click();

    await expect(onTab(page)).toHaveText("Fuel gauge");
    await expect(page.locator("[data-tab]")).not.toBeFocused();

    await startRenaming(page);
    await page.keyboard.type("Speedometer");
    await toggle.click();

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("is renamed in a field on its tab, which leaves what is beside it where it is", async ({ page }) => {
    const add = page.getByRole("button", { name: "New project" });
    const before = await add.boundingBox();

    await startRenaming(page);

    const [field, name] = await Promise.all([page.getByRole("textbox", { name: "Document name" }), page.locator("[data-tab]")].map(async part => (await part.boundingBox())!));

    expect(field!.x).toBeGreaterThanOrEqual(name!.x);
    expect(field!.x).toBeLessThan(name!.x + 12);

    await page.keyboard.type("The fuel gauge of every car");
    expect(await add.boundingBox()).toEqual(before);

    await page.keyboard.press("Enter");
    await expect(onTab(page)).toHaveText("The fuel gauge of every car");
    expect((await page.locator("[data-tab]").boundingBox())!.width).toBeGreaterThan(name!.width);
  });

  test("has a click land on what is beside its name while it is renamed", async ({ page }) => {
    await addTextDraw(page);
    await startRenaming(page);
    await page.keyboard.type("Fuel gauge");
    await page.getByRole("button", { name: "Undo" }).click();

    // The click left the field, which kept the name, and then undid that.
    await expect(onTab(page)).toHaveText("Untitled");
    await expect(page.getByRole("button", { name: "Redo" })).toBeEnabled();
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
  });

  test("is left alone by the shortcuts while its name is typed", async ({ page }) => {
    await addTextDraw(page);
    await addTextDraw(page);
    await startRenaming(page);

    const field = page.getByRole("textbox", { name: "Document name" });

    await page.keyboard.type("HUDS");

    // Each of these is a shortcut on the stage, and belongs to the field here.
    await page.keyboard.press("Backspace");
    await expect(field).toHaveValue("HUD");

    await page.keyboard.press("Delete");
    await page.keyboard.press("ControlOrMeta+d");
    await page.keyboard.press("ControlOrMeta+a");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");

    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
    await expect(field).toBeFocused();

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Speedometer");
    await page.keyboard.press("Enter");

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
  });

  test("lets the shortcuts that do not type run while its name is typed", async ({ page }) => {
    await startRenaming(page);
    await page.keyboard.type("Speedo");
    await page.keyboard.press("ControlOrMeta+Shift+1");

    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
    await expect(page.getByRole("textbox", { name: "Document name" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "Document name" })).toHaveValue("Speedo");
  });

  test("keeps its selection when Escape closes its menu", async ({ page }) => {
    await addTextDraw(page);
    await page.getByRole("button", { name: "File", exact: true }).click();

    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByRole("menu")).toBeFocused();

    await page.keyboard.press("Escape");

    await expect(page.getByRole("menu")).toBeHidden();
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
  });

  test("offers two ways to support the author from its menu, by the pointer and by the keyboard, each in a tab of its own", async ({ page, context }) => {
    // Nothing of the web is asked for: the tabs are answered here.
    await context.route(/^https:/, route => route.fulfill({ contentType: "text/html", body: "<title>The web</title>" }));

    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Support SATD" }).click();

    const [sponsor] = await Promise.all([context.waitForEvent("page"), page.getByRole("menuitem", { name: "Sponsor on GitHub" }).click()]);

    await expect(sponsor).toHaveURL("https://github.com/sponsors/eoussama");
    await sponsor.close();
    await expect(page.getByRole("menu")).toHaveCount(0);

    await page.getByRole("button", { name: "File", exact: true }).press("Enter");
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitem", { name: "Support SATD" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Leave a tip" })).toBeFocused();

    const [tip] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);

    await expect(tip).toHaveURL("https://to.ouss.es/tip");
    await tip.close();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});
