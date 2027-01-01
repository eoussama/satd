import type { Locator, Page } from "@playwright/test";

import type { IScene } from "../../src/core/types/scene.type.ts";

import { expect, test } from "@playwright/test";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, layer, property, readTextDraws } from "./helpers/document.helper.ts";
import { buildPng } from "./helpers/game.helper.ts";
import { closeSettings, onTab, openEditor, openRecent, openSettings, pickFromMenu, renameDocument, saveStatus, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { readCamera, readScreen } from "./helpers/stores.helper.ts";
import { visitBefore } from "./helpers/visit.helper.ts";



test.describe("the projects", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("say that everything is saved in an editor nobody touched", async ({ page }) => {
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("survive a reload: the document, what is hidden and locked, the target screen and the camera", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Box");
    await addTextDraw(page, "Sprite");
    await renameDocument(page, "Speedometer");
    await layer(page, "TextDraw2").click();
    await page.keyboard.press("ControlOrMeta+Shift+h");
    await layer(page, "TextDraw3").click();
    await page.keyboard.press("ControlOrMeta+Shift+l");
    await page.getByRole("button", { name: /^Target screen/ }).click();
    await page.getByRole("menuitemradio", { name: "1280 × 720" }).click();
    await page.mouse.move(640, 400);
    await page.mouse.wheel(120, 80);
    await waitUntilSaved(page);

    const before = { textdraws: await readTextDraws(page), camera: await readCamera(page) };

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    expect(await readTextDraws(page)).toEqual(before.textdraws);
    expect(await readScreen(page)).toEqual({ width: 1280, height: 720 });
    expect(await readCamera(page)).toEqual(before.camera);
    expect(await page.evaluate("[...window.__SATD__.document.getState().hidden].length")).toBe(1);
    expect(await page.evaluate("[...window.__SATD__.document.getState().locked].length")).toBe(1);

    // What was done before the reload is not there to undo: the history is the session's.
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("keep a change made just before the window is left", async ({ page }) => {
    await addTextDraw(page);
    await waitUntilSaved(page);
    await addTextDraw(page, "Box");
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();

    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
  });

  test("open again at once after the page was left for another one a moment after a change, which is there", async ({ page }) => {
    await addTextDraw(page);
    await waitUntilSaved(page);
    // Safari puts the page away in the middle of what it does. What it was writing kept the database from the page that is opened next.
    await addTextDraw(page, "Box");
    await page.goto("about:blank");
    await openEditor(page);

    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
  });

  test("say nothing of saving while the canvas is only looked around, and keep where it was left once the camera rests", async ({ page }) => {
    await addTextDraw(page);
    await waitUntilSaved(page);

    // Everything the status bar says of the saving from here on is noted, each thing once.
    await page.evaluate(`(() => {
      window.__said__ = new Set();
      new MutationObserver(() => window.__said__.add(document.querySelector("[data-slot=save-status]").textContent))
        .observe(document.querySelector("footer"), { subtree: true, childList: true, characterData: true });
    })()`);
    await page.mouse.move(640, 400);

    // The camera moves for longer than a change waits to be kept, and never rests that long.
    for (let turn = 0; turn < 40; turn++) {
      await page.mouse.wheel(6, 4);
      await page.waitForTimeout(25);
    }

    const camera = await readCamera(page);

    await expect.poll(async () => page.evaluate("window.__SATD__.project.getState().kept.camera")).toEqual(camera);
    expect(await page.evaluate("[...window.__said__].filter(text => text !== 'Saved')")).toEqual([]);
  });

  test("stay apart: what is done to one is not done to the other, and the one that was open opens again", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Box");
    await renameDocument(page, "First");
    await waitUntilSaved(page);

    await pickFromMenu(page, /^New project/);
    await expect(onTab(page)).toHaveText("Untitled");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();

    await addTextDraw(page, "Sprite");
    await renameDocument(page, "Second");
    await waitUntilSaved(page);

    await openRecent(page, "First");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([1, 1]);

    await addTextDraw(page, "Model preview");
    await waitUntilSaved(page);

    await openRecent(page, "Second");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([4]);

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(onTab(page)).toHaveText("Second");

    await openRecent(page, "First");
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
  });

  test("are listed with their TextDraws and how long ago they were edited, the one edited last first", async ({ page }) => {
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await addTextDraw(page);
    await renameDocument(page, "First");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^New project/);
    await addTextDraw(page);
    await addTextDraw(page);
    await renameDocument(page, "Second");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^New project/);

    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();

    await expect(page.getByRole("menuitem", { name: /TextDraws? · / })).toHaveText(["Second2 TextDraws · open", "First1 TextDraw · open"]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await tab(page, "First").click({ button: "middle" });
    await expect(tab(page, "First")).toHaveCount(0);

    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: /TextDraws? · / })).toHaveText(["Second2 TextDraws · open", "First1 TextDraw · just now"]);
    await expect(page.getByRole("menuitem", { name: /TextDraws? · / })).toHaveCount(2);
  });

  test("keep nothing of a new project that was only looked at", async ({ page }) => {
    await page.mouse.move(640, 400);
    await page.mouse.wheel(200, 100);
    await pickFromMenu(page, /^New project/);
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();

    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
  });

  test("are duplicated under their name followed by copy, and the copy is a project of its own", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await pickFromMenu(page, "Duplicate project");

    await expect(onTab(page)).toHaveText("Speedometer copy");
    await expect(toast(page, "Duplicated as Speedometer copy")).toBeVisible();

    await addTextDraw(page, "Box");
    await waitUntilSaved(page);
    await openRecent(page, "Speedometer");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
  });

  test("are deleted, with the one edited before shown in their place, and brought back from the toast", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "First");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^New project/);
    await addTextDraw(page);
    await addTextDraw(page);
    await renameDocument(page, "Second");
    await waitUntilSaved(page);

    await pickFromMenu(page, "Delete project");
    await page.getByRole("alertdialog", { name: "Delete Second?" }).getByRole("button", { name: "Delete" }).click();

    await expect(onTab(page)).toHaveText("First");
    await expect(toast(page, "Deleted Second")).toBeVisible();
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await toast(page, "Deleted Second").getByRole("button", { name: "Undo" }).click();

    await expect(onTab(page)).toHaveText("Second");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(toast(page, "Deleted Second")).toBeHidden();

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(onTab(page)).toHaveText("Second");
    await openRecent(page, "First");
  });

  test("are deleted only after a question, unless the settings have the editor not ask", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);

    await pickFromMenu(page, "Delete project");

    const question = page.getByRole("alertdialog", { name: "Delete Speedometer?" });

    await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    await expect(onTab(page)).toHaveText("Speedometer");

    await pickFromMenu(page, "Delete project");
    await question.getByRole("button", { name: "Delete" }).click();

    await expect(onTab(page)).toHaveText("Untitled");

    // With the question turned off in the settings, a project goes at once.
    await addTextDraw(page);
    await renameDocument(page, "Radar");
    await waitUntilSaved(page);

    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("switch", { name: "Ask before deleting a project" }).click();
    await closeSettings(page);
    await pickFromMenu(page, "Delete project");

    await expect(page.getByRole("alertdialog")).toBeHidden();
    await expect(toast(page, "Deleted Radar")).toBeVisible();
  });

  test("start for the server and over the picture the settings say, and leave the one that is open its own", async ({ page }) => {
    test.skip(SCENES.length === 0, "This version comes with no picture");

    const [{ name, title }] = SCENES as readonly [IScene];
    const server = page.getByRole("complementary", { name: "Text" }).getByRole("button", { pressed: true, name: /^(?:open\.mp|SA-MP)$/ });
    const background = page.getByRole("complementary", { name: "Properties" }).getByRole("combobox", { name: "Background" });

    await openPawn(page);
    await addTextDraw(page);
    await expect(server).toHaveText("open.mp");

    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("button", { name: "SA-MP" }).click();
    await dialog.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: title, exact: true }).click();
    await closeSettings(page);
    await expect(server).toHaveText("open.mp");
    expect(await page.evaluate("window.__SATD__.view.getState().background.kind")).toBe("black");

    const [response] = await Promise.all([page.waitForResponse(`**/backgrounds/${name}.webp`), pickFromMenu(page, /^New project/)]);

    expect(response.ok()).toBe(true);
    await expect(onTab(page)).toHaveText("Untitled 2");
    await expect(background).toHaveText("Picture");
    await expect(page.getByRole("button", { name: title, exact: true })).toHaveAttribute("aria-pressed", "true");

    // Nobody touched it: it is kept nowhere until something is done in it.
    expect(await page.evaluate("window.__SATD__.project.getState().projects.length")).toBe(1);
    await expect(server).toHaveText("SA-MP");
    await addTextDraw(page);
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(background).toHaveText("Picture");
    expect(await page.evaluate("window.__SATD__.view.getState().background.scene")).toBe(name);

    // The one that was there before is as it was.
    await tab(page, "Untitled").click();
    await expect(background).toHaveText("Black");
    await expect(server).toHaveText("open.mp");
  });

  test("start over a picture of the user's own, each with a copy that is its own from when it is kept", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });
    const dialog = await openSettings(page, "Editor");
    const row = dialog.getByRole("group", { name: "Background" });
    const readKept = async (): Promise<Array<string>> => page.evaluate(`new Promise((resolve) => {
      const opening = indexedDB.open("satd");

      opening.onsuccess = () => {
        const asking = opening.result.transaction("pictures").objectStore("pictures").getAll();

        asking.onsuccess = () => {
          opening.result.close();
          resolve(asking.result.map(picture => picture.name).sort());
        };
      };
    })`);

    await row.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: "Your own picture" }).click();
    await expect(row).toHaveAccessibleDescription(/Black shows until you pick a picture\. One of your own stays in the browser it was chosen in: no file carries it\.$/);

    // Until there is one, new projects are over black, and nothing is said.
    await closeSettings(page);
    await pickFromMenu(page, /^New project/);
    await expect(panel.getByRole("combobox", { name: "Background" })).toHaveText("Black");
    await expect(page.locator("[data-slot=toast]")).toHaveCount(0);

    await openSettings(page, "Editor");

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), row.getByRole("button", { name: "Choose" }).click()]);

    await chooser.setFiles({ name: "street.png", mimeType: "image/png", buffer: buildPng(4, 4, () => [255, 255, 255, 255]) });
    await expect(row.getByRole("button", { name: "Replace" })).toBeVisible();
    await expect(row).toContainText("street.png");
    await closeSettings(page);
    await pickFromMenu(page, /^New project/);
    await expect(panel.locator("[data-slot=background-picture]")).toHaveText("street.png");
    expect(await readKept()).toEqual(["street.png"]);

    await addTextDraw(page);
    await waitUntilSaved(page);
    await expect.poll(readKept).toEqual(["street.png", "street.png"]);

    // What becomes of the one for new projects is nothing to it.
    await openSettings(page, "Editor");
    await dialog.getByRole("button", { name: "Reset settings" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: /^Reset/ }).click();
    await expect(toast(page, "Settings reset")).toBeVisible();
    await expect(row.getByRole("combobox", { name: "Background" })).toHaveText("Black");
    await expect.poll(readKept).toEqual(["street.png"]);
    await closeSettings(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(panel.locator("[data-slot=background-picture]")).toHaveText("street.png");
  });

  test("keep the picture of the user's own they began with where another takes its place, and the window is reloaded right after the first change", async ({ page }) => {
    const shown = page.getByRole("complementary", { name: "Properties" }).locator("[data-slot=background-picture]");
    const dialog = await openSettings(page, "Editor");
    const row = dialog.getByRole("group", { name: "Background" });

    /**
     * @description
     * Choose the picture new projects are laid over, in the settings, which are open
     *
     * @param button - The button that asks for it
     * @param name - What its file is called
     * @returns A promise that settles once the settings show it
     */
    const choose = async (button: string, name: string): Promise<void> => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), row.getByRole("button", { name: button }).click()]);

      await chooser.setFiles({ name, mimeType: "image/png", buffer: buildPng(4, 4, () => [255, 255, 255, 255]) });
      await expect(row).toContainText(name);
    };

    await row.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: "Your own picture" }).click();
    await choose("Choose", "first.png");
    await closeSettings(page);
    await pickFromMenu(page, /^New project/);
    await expect(shown).toHaveText("first.png");

    await openSettings(page, "Editor");
    await choose("Replace", "second.png");
    await closeSettings(page);
    await expect(shown).toHaveText("first.png");

    // Before the project is kept.
    await addTextDraw(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(shown).toHaveText("first.png");

    await pickFromMenu(page, /^New project/);
    await expect(shown).toHaveText("second.png");
  });

  test("start with the target screen and the scope the settings give new things", async ({ page }) => {
    const dialog = await openSettings(page, "Editor");
    const width = dialog.getByRole("spinbutton", { name: "Default screen width" });
    const height = dialog.getByRole("spinbutton", { name: "Default screen height" });

    await width.fill("1280");
    await width.press("Enter");
    await height.fill("720");
    await height.press("Enter");
    await closeSettings(page);

    // The project that is open keeps its own screen. The next one starts with the new one.
    expect(await readScreen(page)).toEqual({ width: 1920, height: 1080 });

    await pickFromMenu(page, /^New project/);

    await expect.poll(async () => readScreen(page)).toEqual({ width: 1280, height: 720 });
  });
});

test.describe("a browser that keeps nothing", () => {
  test("says so in the status bar, and lets the work go on", async ({ page }) => {
    await page.addInitScript("Object.defineProperty(window, \"indexedDB\", { value: undefined, configurable: true });");
    await openEditor(page);

    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps nothing");
    await expect(page.getByRole("alert")).toContainText("Not saved: this browser keeps nothing. Its storage is turned off, as it can be in a private window, or does not answer.");

    await addTextDraw(page);
    await addTextDraw(page, "Box");

    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps nothing");
    await expect(page.getByRole("button", { name: "Not saved: this browser keeps nothing" })).toBeVisible();
  });

  test("says that the work is saved once a file has it, and holds the window only over what the file does not have", async ({ page }) => {
    // Whether the window would be held, told the way a browser asks: by an event that can be kept from going on.
    const held = "(() => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; })()";

    await page.addInitScript("Object.defineProperty(window, \"indexedDB\", { value: undefined, configurable: true });");
    await withoutFilePickers(page);
    await openEditor(page);
    await addTextDraw(page);

    expect(await page.evaluate(held)).toBe(true);

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    expect(download.suggestedFilename()).toBe("Untitled.satd.json");
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");
    await expect(toast(page, "Not saved: this browser keeps nothing")).toHaveCount(0);
    expect(await page.evaluate(held)).toBe(false);

    await addTextDraw(page, "Box");

    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps nothing");
    expect(await page.evaluate(held)).toBe(true);
  });
});

test.describe("a browser whose storage gives out", () => {
  // How much a browser keeps can be set by having it start with nothing, as it is in Firefox.
  test.beforeEach(async ({ page }) => visitBefore(page));

  /**
   * @description
   * Give the document so many TextDraws that the project no longer fits where a test left little room.
   * Each has a text no other has, made by chance: Firefox presses together what it keeps, and four hundred that are the same come to nothing there.
   *
   * @param page - The page the editor is on
   * @returns A promise that settles once the document has them
   */
  async function fill(page: Page): Promise<void> {
    await page.evaluate(`window.__SATD__.document.getState().change("Fill", document => ({
      ...document,
      textdraws: Array.from({ length: 400 }, (_, index) => ({
        ...document.textdraws[0],
        id: "x" + index,
        name: "x" + index,
        text: Array.from(crypto.getRandomValues(new Uint8Array(300)), byte => byte.toString(16)).join(""),
      })),
    }))`);
  }

  test("says that it is full, where to make room and how to keep the work, and a file still takes it", async ({ page, baseURL }) => {
    const session = await page.context().newCDPSession(page);

    await session.send("Storage.overrideQuotaForOrigin", { origin: new URL(baseURL ?? "").origin, quotaSize: 120_000 });
    await withoutFilePickers(page);
    await openEditor(page);
    await addTextDraw(page);
    await waitUntilSaved(page);
    await fill(page);

    await expect(saveStatus(page)).toHaveText("Not saved: the storage of this browser is full");

    const full = toast(page, "Your last changes are only in this window. Save them to a file to keep them, or make room under Game files in the settings.");

    await full.getByRole("button", { name: "Make room", includeHidden: true }).click();
    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
    await closeSettings(page);

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Not saved: the storage of this browser is full" }).click()]);

    expect(download.suggestedFilename()).toBe("Untitled.satd.json");
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");
  });

  test("never lets go of what it could not keep as the project is closed, unless the user says so", async ({ page, baseURL }) => {
    const session = await page.context().newCDPSession(page);

    await session.send("Storage.overrideQuotaForOrigin", { origin: new URL(baseURL ?? "").origin, quotaSize: 120_000 });
    await withoutFilePickers(page);
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Hud");
    await waitUntilSaved(page);
    await fill(page);
    await expect(saveStatus(page)).toHaveText("Not saved: the storage of this browser is full");

    const question = page.getByRole("alertdialog", { name: "Save Hud to a file first?" });

    // Another project beside it asks nothing: this one stays open, and its tab says what is the matter.
    await pickFromMenu(page, /^New project/);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("tab", { name: "Hud, not saved anywhere" })).toBeVisible();
    await tab(page, "Hud").click();
    await expect(page.getByRole("status")).toHaveText(/^400 TextDraws/);

    await pickFromMenu(page, /^Close project/);
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("status")).toHaveText(/^400 TextDraws/);

    await pickFromMenu(page, /^Close project/);

    const [download] = await Promise.all([page.waitForEvent("download"), question.getByRole("button", { name: "Save to a file" }).click()]);

    expect(download.suggestedFilename()).toBe("Hud.satd.json");
    await expect(onTab(page)).toHaveText("Untitled");
  });

  test("keeps every open project again when it is cleared while the editor is open, and says what is gone", async ({ page, baseURL }) => {
    const session = await page.context().newCDPSession(page);

    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Menu");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^Close project/);
    await addTextDraw(page);
    await renameDocument(page, "Radar");
    await waitUntilSaved(page);
    await pickFromMenu(page, /^New project/);
    await addTextDraw(page);
    await addTextDraw(page);
    await renameDocument(page, "Hud");
    await waitUntilSaved(page);
    await session.send("Storage.clearDataForOrigin", { origin: new URL(baseURL ?? "").origin, storageTypes: "all" });
    await expect(toast(page, "The storage of this browser was cleared while SATD was open. Hud, Radar and Menu are kept again, as they are in this window.")).toBeVisible();

    await page.reload();
    await expect(onTab(page)).toHaveText("Hud");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await openRecent(page, "Menu");
    await openRecent(page, "Radar");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
  });

  test("says so when a newer version of the editor has it, with the work still safe in a file", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await addTextDraw(page);
    await waitUntilSaved(page);
    await page.evaluate(`new Promise((resolve) => {
      const request = indexedDB.open("satd", 99);

      request.onsuccess = () => { request.result.close(); resolve(); };
    })`);
    await addTextDraw(page, "Box");

    await expect(saveStatus(page)).toHaveText("Not saved: a newer SATD is open");

    const [download] = await Promise.all([page.waitForEvent("download"), toast(page, "Not saved: a newer SATD is open").getByRole("button", { name: "Save to a file", includeHidden: true }).click()]);

    expect(download.suggestedFilename()).toBe("Untitled.satd.json");
  });
});

test.describe("two windows", () => {
  /**
   * @description
   * Open a second window of the editor, onto the project the first one has
   *
   * @param page - The first window
   * @returns The second window, once it says where the project is
   */
  async function openSecond(page: Page): Promise<Page> {
    const other = await page.context().newPage();

    await other.goto("/");
    await expect(away(other)).toBeVisible();

    return other;
  }

  /**
   * @description
   * Find what lies over a window whose project another one has
   *
   * @param page - The window
   * @returns The dialog
   */
  function away(page: Page): Locator {
    return page.getByRole("alertdialog", { name: /is open in another window/ });
  }

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);
  });

  test("edit a project one at a time: the second is told, and can take it over with every change made in the first", async ({ page }) => {
    const other = await openSecond(page);

    // Nothing can be done under what the second window says.
    await other.keyboard.press("Escape");
    await other.keyboard.press("ControlOrMeta+a");
    await other.keyboard.press("Delete");
    await expect(away(other)).toBeVisible();

    // The first goes on, and leaves a name half typed.
    await addTextDraw(page, "Box");
    await page.getByRole("textbox", { name: "Name", exact: true }).fill("gBox");

    await away(other).getByRole("button", { name: "Go on here" }).click();
    await expect(away(other)).toBeHidden();
    expect((await readTextDraws(other)).map(({ name }) => name)).toEqual(["TextDraw1", "gBox"]);
    await expect(away(page)).toContainText("It was taken over there, with every change made here.");

    // And back, with what was done in the second.
    await addTextDraw(other, "Sprite");
    await away(page).getByRole("button", { name: "Go on here" }).click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    await expect(away(other)).toBeVisible();
    await addTextDraw(page, "Text");
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("go on by themselves with a project once the window that had it is closed", async ({ page }) => {
    const other = await openSecond(page);

    await away(other).getByRole("button", { name: "Go on here" }).click();
    await addTextDraw(other, "Box");
    await waitUntilSaved(other);
    await expect(away(page)).toBeVisible();
    await other.close();
    await page.evaluate("window.dispatchEvent(new Event('focus'))");

    await expect(away(page)).toBeHidden();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
  });

  test("are told that their project was deleted in the other, and of nothing else", async ({ page }) => {
    const other = await openSecond(page);

    await away(other).getByRole("button", { name: "Go on here" }).click();
    await expect(away(page)).toBeVisible();
    await pickFromMenu(other, /^Delete/);
    await other.getByRole("alertdialog", { name: "Delete Speedometer?" }).getByRole("button", { name: "Delete" }).click();
    await expect(toast(other, "Deleted Speedometer")).toBeVisible();
    await page.evaluate("window.dispatchEvent(new Event('focus'))");

    await expect(toast(page, "Speedometer is no longer in this browser. It was deleted in another window.")).toBeVisible();
    await expect(onTab(page)).toHaveText("Untitled");
    await expect(page.locator("[data-slot=toast]")).toHaveCount(1);
  });

  test("have a project each, list what the other keeps, and have their own back after a reload", async ({ page }) => {
    const other = await openSecond(page);

    await away(other).getByRole("button", { name: "New project" }).click();
    await addTextDraw(other);
    await addTextDraw(other);
    await renameDocument(other, "Menu");
    await waitUntilSaved(other);

    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: /^Menu\s*2 TextDraws/ })).toBeVisible();

    // One that is open in the other window is asked about before it is opened here.
    await page.getByRole("menuitem", { name: /^Menu/ }).click();
    await page.getByRole("alertdialog", { name: "Menu is open in another window" }).getByRole("button", { name: "Cancel" }).click();
    await expect(onTab(page)).toHaveText("Speedometer");

    await page.reload();
    await other.reload();
    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(onTab(other)).toHaveText("Menu");
  });

  test("have their project back when the page is left and come back to with the back button, with what was typed last", async ({ page }) => {
    await page.getByRole("textbox", { name: "Name", exact: true }).fill("gNeedle");
    await page.goto("/notices.txt");
    await page.goBack();

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(layer(page, "gNeedle")).toBeVisible();
    await expect.poll(async () => page.evaluate("navigator.locks.query().then(({ held }) => held.filter(({ name }) => name.startsWith('satd.project.')).length)")).toBe(1);
    await expect(away(page)).toHaveCount(0);
  });

  test("have what was still being typed in a field of one that is closed", async ({ page, context }) => {
    // It is there before the other is closed: some browsers go with their last window.
    const next = await context.newPage();

    await page.bringToFront();
    await property(page, "Position X").fill("123");
    await page.close({ runBeforeUnload: true });
    await next.goto("/");
    await expect(onTab(next)).toHaveText("Speedometer");
    await expect.poll(async () => (await readTextDraws(next)).at(-1)?.position.x).toBe(123);
  });

  test("have the same settings, whichever they are changed in", async ({ page }) => {
    const other = await openSecond(page);

    await away(other).getByRole("button", { name: "New project" }).click();

    const grid = "window.__SATD__.settings.getState().settings.view.grid";
    const rulers = "window.__SATD__.settings.getState().settings.view.rulers";

    await page.evaluate("window.__SATD__.view.getState().toggleOption('grid')");
    await expect.poll(async () => other.evaluate(grid)).toBe(await page.evaluate(grid));
    await other.evaluate("window.__SATD__.view.getState().toggleOption('rulers')");
    await expect.poll(async () => page.evaluate(rulers)).toBe(await other.evaluate(rulers));
    expect(await other.evaluate(grid)).toBe(await page.evaluate(grid));
  });
});
