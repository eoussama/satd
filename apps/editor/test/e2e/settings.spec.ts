import { readFile, writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { addTextDraw, property, readTextDraws } from "./helpers/document.helper.ts";
import { closeSettings, openEditor, openSettings, recordShortcut, shortcut, toast, withoutFilePickers } from "./helpers/project.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";



const UNDO = shortcut("Ctrl+Z", "⌘Z");
const UNDO_U = shortcut("Ctrl+U", "⌘U");
const DUPLICATE = shortcut("Ctrl+D", "⌘D");

test.describe("the settings", () => {
  test.beforeEach(async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("open from the top bar and from their shortcut, on the section they showed last", async ({ page }) => {
    const dialog = await openSettings(page);

    await expect(dialog.getByRole("tab", { name: "Shortcuts" })).toHaveAttribute("aria-selected", "true");
    await expect(dialog.getByRole("tab")).toHaveText(["Shortcuts", "Canvas", "Editor", "Game files", "About"]);

    await dialog.getByRole("tab", { name: "Canvas" }).click();
    await page.keyboard.press("ControlOrMeta+,");
    await expect(dialog).toBeHidden();

    await page.keyboard.press("ControlOrMeta+,");
    await expect(dialog.getByRole("heading", { name: "Canvas", level: 2 })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("go from section to section with the keyboard alone, down and up their list", async ({ page }) => {
    const dialog = page.getByRole("dialog", { name: "Settings" });

    await page.keyboard.press("ControlOrMeta+,");
    await expect(dialog.getByRole("tab", { name: "Shortcuts" })).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(dialog.getByRole("tab", { name: "Editor" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Editor", level: 2 })).toBeVisible();

    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Canvas", level: 2 })).toBeVisible();
  });

  test("list every command with its shortcut, and keep the keys of the editor away while they are open", async ({ page }) => {
    const dialog = await openSettings(page);

    await expect(dialog.getByRole("button", { name: `Change ${UNDO}, a shortcut of Undo` })).toHaveText(UNDO);
    await expect(dialog.getByRole("region", { name: "File" }).getByRole("listitem")).toHaveText([/^New project/, /^Open file/, /^Close project/, /^Close other projects/, /^Close projects to the left/, /^Close projects to the right/, /^Close saved projects/, /^Reopen closed project/, /^Save file/, /^Save file as/, /^Save as a template/, /^Import from Pawn/, /^Export to Pawn/, /^Copy as Pawn/, /^Download as Pawn/, /^Copy link/, /^Copy link with a password/, /^Export as a picture/, /^Copy as text/, /^Save as text/, /^Copy guide for AI chats/, /^Settings/, /^Command menu/]);

    // T takes up the tool that draws a text on the canvas. In the dialog it is a letter, and does nothing.
    await dialog.getByRole("tab", { name: "About" }).focus();
    await page.keyboard.press("t");
    await closeSettings(page);

    await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("change a shortcut, which runs its command at once, is still changed after a reload, and is reset", async ({ page }) => {
    await addTextDraw(page);
    await openSettings(page);
    await recordShortcut(page, `Change ${UNDO}, a shortcut of Undo`, "ControlOrMeta+u");

    const dialog = page.getByRole("dialog", { name: "Settings" });

    await expect(dialog.getByRole("button", { name: `Change ${UNDO_U}, a shortcut of Undo` })).toHaveText(UNDO_U);
    await expect(dialog.getByRole("button", { name: `Change ${UNDO}, a shortcut of Undo` })).toHaveCount(0);
    await closeSettings(page);

    // The old shortcut runs nothing anymore, the new one undoes, and the button of the command shows it.
    await page.getByRole("main").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    await page.keyboard.press("ControlOrMeta+u");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await page.getByRole("button", { name: "Redo" }).hover();
    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.getByText(`Undo${UNDO_U}`, { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await addTextDraw(page);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    await page.keyboard.press("ControlOrMeta+u");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");

    await openSettings(page);
    await dialog.getByRole("button", { name: "Reset the shortcuts of Undo" }).click();
    await expect(dialog.getByRole("button", { name: `Change ${UNDO}, a shortcut of Undo` })).toBeVisible();
    await closeSettings(page);

    await page.getByRole("button", { name: "Redo" }).click();
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    await page.getByRole("main").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("ControlOrMeta+u");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("give a command a second shortcut, remove one, give every command back its defaults at once, and take that back", async ({ page }) => {
    const dialog = await openSettings(page);

    await recordShortcut(page, "Add a shortcut to Undo", "Alt+Backspace");
    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Undo$/ })).toHaveCount(2);

    await dialog.getByRole("button", { name: `Remove ${UNDO} from Undo` }).click();
    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Undo$/ })).toHaveCount(1);

    await dialog.getByRole("button", { name: "Reset all" }).click();
    await page.getByRole("alertdialog", { name: "Reset all shortcuts?" }).getByRole("button", { name: "Reset shortcuts" }).click();

    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Undo$/ })).toHaveText([UNDO]);
    await expect(dialog.getByRole("button", { name: "Reset all" })).toBeDisabled();

    // The toast that says so brings back the shortcuts that were.
    await toast(page, "Shortcuts reset").getByRole("button", { name: "Undo" }).click();

    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Undo$/ })).toHaveText([shortcut("Alt+Backspace", "⌥⌫")]);
    await expect(dialog.getByRole("button", { name: "Reset all" })).toBeEnabled();
  });

  test("keep the name of a command whole however many shortcuts it has", async ({ page }) => {
    const dialog = await openSettings(page);
    const name = dialog.getByRole("listitem").filter({ hasText: /^Duplicate/ }).getByText("Duplicate", { exact: true });

    for (const keys of ["ControlOrMeta+Backspace", "ArrowUp", "ControlOrMeta+Alt+Shift+F11", "ControlOrMeta+Alt+Shift+k", "ControlOrMeta+Alt+Shift+j", "ControlOrMeta+Alt+Shift+F12"]) {
      await recordShortcut(page, "Add a shortcut to Duplicate", keys);
    }

    await expect(dialog.getByRole("button", { name: /^Change .+, a shortcut of Duplicate$/ })).toHaveCount(7);
    expect(await name.evaluate(element => element.scrollWidth <= element.clientWidth && element.clientWidth > 0)).toBe(true);
  });

  test("give up on a shortcut that is being recorded with Escape, and stay open", async ({ page }) => {
    const dialog = await openSettings(page);
    const button = dialog.getByRole("button", { name: `Change ${UNDO}, a shortcut of Undo` });

    await button.click();
    await expect(button).toHaveText("Press a shortcut");
    await page.keyboard.press("Escape");

    await expect(button).toHaveText(UNDO);
    await expect(dialog).toBeVisible();
  });

  test("leave a letter to the field it is typed in, whatever command was given it", async ({ page }) => {
    await addTextDraw(page);

    const dialog = await openSettings(page);

    // Zooming in runs while typing, by Control or Command and the plus. A letter given to it is still a letter in a field.
    await recordShortcut(page, "Add a shortcut to Zoom in", "x");
    await dialog.getByRole("textbox", { name: "Search commands" }).pressSequentially("xx");
    await expect(dialog.getByRole("textbox", { name: "Search commands" })).toHaveValue("xx");
    await closeSettings(page);

    const before = await readCamera(page);

    await property(page, "Name").fill("");
    await property(page, "Name").pressSequentially("Box");
    await page.keyboard.press("Enter");

    await expect(property(page, "Name")).toHaveValue("Box");
    expect(await readCamera(page)).toEqual(before);

    // On the canvas the letter is the shortcut it was made.
    await page.getByRole("main").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("x");
    await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(before.zoom);
  });

  test("give up on what is typed in a field with Escape, and stay open until the next one", async ({ page }) => {
    const dialog = await openSettings(page);
    const search = dialog.getByRole("textbox", { name: "Search commands" });

    await search.fill("zoom");
    await page.keyboard.press("Escape");

    await expect(search).toHaveValue("");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("tab", { name: "Canvas" }).click();

    const nudge = dialog.getByRole("spinbutton", { name: "Nudge", exact: true });

    await nudge.fill("77");
    await page.keyboard.press("Escape");

    await expect(nudge).toHaveValue("1");
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("show a conflict as it arises, with the other command, and settle it by taking the shortcut over", async ({ page }) => {
    await addTextDraw(page);

    const dialog = await openSettings(page);
    const conflicts = dialog.locator("[data-slot=shortcut-conflict]");

    await expect(conflicts).toHaveCount(0);
    await recordShortcut(page, "Add a shortcut to Undo", "ControlOrMeta+d");

    await expect(conflicts).toHaveCount(2);
    await expect(conflicts.first()).toContainText(`${DUPLICATE} is also a shortcut of Duplicate. It runs Undo.`);
    await expect(conflicts.last()).toContainText(`${DUPLICATE} is also a shortcut of Undo. It runs Undo.`);

    await dialog.getByRole("button", { name: `Take over ${DUPLICATE} for Undo` }).click();

    await expect(conflicts).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: `Change ${DUPLICATE}, a shortcut of Duplicate` })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: `Change ${DUPLICATE}, a shortcut of Undo` })).toBeVisible();
    await closeSettings(page);

    // The shortcut undoes now, where it used to duplicate.
    await page.getByRole("main").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("ControlOrMeta+d");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("warn of a shortcut the browser keeps for itself", async ({ page }) => {
    const dialog = await openSettings(page);

    await recordShortcut(page, "Add a shortcut to Redo", "ControlOrMeta+Shift+p");

    await expect(dialog.locator("[data-slot=shortcut-reserved]")).toHaveText(/may never reach the editor\. Firefox opens a private window\.$/);
  });

  test("search the commands by name, and by pressing a shortcut", async ({ page }) => {
    const dialog = await openSettings(page);
    const rows = dialog.getByRole("listitem");

    await dialog.getByRole("textbox", { name: "Search commands" }).fill("zoom");
    await expect(rows).toHaveText([/^Zoom in/, /^Zoom out/, /^Zoom to 100%/, /^Zoom to fit/, /^Zoom to selection/, /^Zoom tool/]);

    await dialog.getByRole("button", { name: "Clear the search" }).click();
    await dialog.getByRole("button", { name: "Search by pressing a shortcut" }).click();
    await page.keyboard.press("ControlOrMeta+z");

    await expect(dialog.getByRole("textbox", { name: "Search by shortcut" })).toHaveValue(UNDO);
    await expect(rows).toHaveText([/^Undo/]);

    await page.keyboard.press("ControlOrMeta+Shift+F9");
    await expect(dialog.getByRole("status")).toHaveText("No command found");
  });

  test("have the wheel zoom the canvas, at once", async ({ page }) => {
    const dialog = await openSettings(page, "Canvas");

    await dialog.getByRole("combobox", { name: "Mouse wheel" }).click();
    await page.getByRole("option", { name: "Zooms" }).click();
    await closeSettings(page);

    const before = await readCamera(page);

    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, -100);

    await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(before.zoom);
  });

  test("toggle the grid from the settings as the view menu does", async ({ page }) => {
    const dialog = await openSettings(page, "Canvas");

    await dialog.getByRole("switch", { name: "Show the grid" }).click();
    await closeSettings(page);
    await page.getByRole("button", { name: "View", exact: true }).click();

    await expect(page.getByRole("menuitemcheckbox", { name: /^Grid/ })).toHaveAttribute("aria-checked", "true");
  });

  test("make a new TextDraw per-player once the editor section says so", async ({ page }) => {
    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("combobox", { name: "Scope" }).click();
    await page.getByRole("option", { name: "Per-player" }).click();
    await closeSettings(page);
    await addTextDraw(page);

    expect((await readTextDraws(page))[0]?.scope).toBe(1);
  });

  test("say in the about section that no file of the game is shipped, where the references are and how the author is supported", async ({ page }) => {
    const dialog = await openSettings(page, "About");

    await expect(dialog.getByText("SATD ships no file of the game.")).toBeVisible();
    await expect(dialog.getByText(/it reads from your own copy of the game's files, in your browser/)).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Repository" })).toHaveAttribute("href", "https://github.com/eoussama/satd");
    await expect(dialog.getByRole("link", { name: "MIT License" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Leave a tip" })).toHaveAttribute("href", "https://to.ouss.es/tip");
    await expect(dialog.getByRole("link", { name: "Sponsor on GitHub" })).toHaveAttribute("href", "https://github.com/sponsors/eoussama");
    await expect(dialog.getByRole("link", { name: "TextDraws written as text" })).toBeVisible();
    // Who made the pictures of San Andreas is said for as long as there are any.
    await expect(dialog.getByRole("link")).toHaveCount(SCENES.length > 0 ? 10 : 9);
    await expect(dialog.locator("a[href=\"https://github.com/eoussama/satd/tree/master/apps/editor/public/backgrounds\"]")).toHaveCount(SCENES.length > 0 ? 1 : 0);

    // The licenses of what the editor is made with are a file of the build.
    const response = await page.request.get(await dialog.getByRole("link", { name: "Third-party notices" }).getAttribute("href") ?? "");

    expect(response.ok()).toBe(true);
    expect(await response.text()).toMatch(/^@fontsource-variable\/inter [\s\S]+^react \d[\s\S]+^The letters of the chat/m);
  });

  test("are exported to a file, reset, and imported back from the file", async ({ page }, testInfo) => {
    const dialog = await openSettings(page, "Canvas");
    const nudge = dialog.getByRole("spinbutton", { name: "Nudge", exact: true });

    await nudge.fill("4");
    await nudge.press("Enter");

    const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Export settings" }).click()]);
    const path = testInfo.outputPath(download.suggestedFilename());

    await download.saveAs(path);

    expect(download.suggestedFilename()).toBe("satd-settings.json");
    expect(JSON.parse(await readFile(path, "utf8"))).toMatchObject({ version: 1, canvas: { nudge: 4 }, shortcuts: { version: 1, overrides: {} } });

    await dialog.getByRole("button", { name: "Reset settings" }).click();
    await page.getByRole("alertdialog", { name: "Reset all settings?" }).getByRole("button", { name: "Reset settings" }).click();
    await expect(nudge).toHaveValue("1");

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), dialog.getByRole("button", { name: "Import settings" }).click()]);

    await chooser.setFiles(path);

    await expect(nudge).toHaveValue("4");
    await expect(toast(page, "Settings imported from satd-settings.json")).toBeVisible();
  });

  test("are brought back from the toast that says they were reset, which stays within reach over the dialog", async ({ page }) => {
    const dialog = await openSettings(page, "Canvas");
    const nudge = dialog.getByRole("spinbutton", { name: "Nudge", exact: true });

    await nudge.fill("4");
    await nudge.press("Enter");
    await dialog.getByRole("button", { name: "Reset settings" }).click();
    await page.getByRole("alertdialog", { name: "Reset all settings?" }).getByRole("button", { name: "Reset settings" }).click();
    await expect(nudge).toHaveValue("1");

    await toast(page, "Settings reset").getByRole("button", { name: "Undo" }).click();

    await expect(nudge).toHaveValue("4");
    await expect(dialog).toBeVisible();
  });

  test("refuse a file that is not settings, say why, and change nothing", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("not-settings.json");
    const project = testInfo.outputPath("project.satd.json");
    const dialog = await openSettings(page, "Canvas");
    const nudge = dialog.getByRole("spinbutton", { name: "Nudge", exact: true });

    await nudge.fill("4");
    await nudge.press("Enter");
    await writeFile(path, JSON.stringify({ version: 1, panels: {}, view: {}, canvas: { nudge: 9 }, editor: {}, shortcuts: { version: 1, overrides: { "edit.undo": ["hyper+z"] } } }));
    await writeFile(project, JSON.stringify({ version: 1, document: { version: 1, name: "Speedometer", textdraws: [] }, editor: { hidden: [], locked: [], screen: { width: 1280, height: 720 }, camera: null } }));

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), dialog.getByRole("button", { name: "Import settings" }).click()]);

    await chooser.setFiles(path);

    await expect(toast(page, /^not-settings\.json was not imported\. The shortcuts cannot be read\./)).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("not-settings.json was not imported.");
    await expect(nudge).toHaveValue("4");

    // A project has a version too, and none of the settings: taken for settings, it would put every one of them back to its default.
    const [again] = await Promise.all([page.waitForEvent("filechooser"), dialog.getByRole("button", { name: "Import settings" }).click()]);

    await again.setFiles(project);

    await expect(toast(page, "project.satd.json was not imported. There are no SATD settings in it, or a part of them is missing.")).toBeVisible();
    await expect(nudge).toHaveValue("4");
  });
});
