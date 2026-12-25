import { expect, test } from "@playwright/test";

import { addTextDraw, layer, readTextDraws } from "./helpers/document.helper.ts";
import { closeSettings, openEditor, openRecent, openSettings, pickFromDocumentMenu, renameDocument, saveStatus, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { readCamera, readScreen } from "./helpers/stores.helper.ts";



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

    await expect(page.getByRole("button", { name: "Document Speedometer" })).toBeVisible();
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

    await pickFromDocumentMenu(page, /^New project/);
    await expect(page.getByRole("button", { name: "Document Untitled" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();

    await addTextDraw(page, "Sprite");
    await renameDocument(page, "Second");
    await waitUntilSaved(page);

    await openRecent(page, "First");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([1, 1]);

    await addTextDraw(page, "Model preview");
    await waitUntilSaved(page);

    await openRecent(page, "Second");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([4]);

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();

    await openRecent(page, "First");
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
  });

  test("are listed with their TextDraws and how long ago they were edited, the one edited last first", async ({ page }) => {
    await page.getByRole("button", { name: /^Document/ }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await addTextDraw(page);
    await renameDocument(page, "First");
    await waitUntilSaved(page);
    await pickFromDocumentMenu(page, /^New project/);
    await addTextDraw(page);
    await addTextDraw(page);
    await renameDocument(page, "Second");
    await waitUntilSaved(page);
    await pickFromDocumentMenu(page, /^New project/);

    await page.getByRole("button", { name: /^Document/ }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();

    await expect(page.getByRole("menuitem", { name: /TextDraws? · / })).toHaveText(["Second2 TextDraws · just now", "First1 TextDraw · just now"]);
    await expect(page.getByRole("menuitem", { name: /TextDraws? · / })).toHaveCount(2);
  });

  test("are not written over from a window that shows them as they were before another window changed them", async ({ page, context }) => {
    await addTextDraw(page);
    await waitUntilSaved(page);

    const other = await context.newPage();

    await openEditor(other);
    await expect(other.getByRole("status")).toHaveText("1 TextDraw");
    await addTextDraw(other, "Box");
    await addTextDraw(other, "Sprite");
    await waitUntilSaved(other);

    // The first window still shows one TextDraw. Looking around in it is enough for it to have something to keep.
    await page.bringToFront();
    await page.mouse.move(640, 400);
    await page.mouse.wheel(60, 40);

    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps a later version");
    await expect(page.getByRole("status")).toHaveText(/^1 TextDraw/);

    await page.reload();

    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("keep nothing of a new project that was only looked at", async ({ page }) => {
    await page.mouse.move(640, 400);
    await page.mouse.wheel(200, 100);
    await pickFromDocumentMenu(page, /^New project/);
    await page.getByRole("button", { name: /^Document/ }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();

    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
  });

  test("are duplicated under their name followed by copy, and the copy is a project of its own", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await pickFromDocumentMenu(page, "Duplicate");

    await expect(page.getByRole("button", { name: "Document Speedometer copy" })).toBeVisible();
    await expect(toast(page, "Duplicated as Speedometer copy")).toBeVisible();

    await addTextDraw(page, "Box");
    await waitUntilSaved(page);
    await openRecent(page, "Speedometer");

    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
  });

  test("are deleted, with the one edited before shown in their place, and brought back from the toast", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "First");
    await waitUntilSaved(page);
    await pickFromDocumentMenu(page, /^New project/);
    await addTextDraw(page);
    await addTextDraw(page);
    await renameDocument(page, "Second");
    await waitUntilSaved(page);

    await pickFromDocumentMenu(page, "Delete");
    await page.getByRole("alertdialog", { name: "Delete Second?" }).getByRole("button", { name: "Delete" }).click();

    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();
    await expect(toast(page, "Deleted Second")).toBeVisible();
    await page.getByRole("button", { name: /^Document/ }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await toast(page, "Deleted Second").getByRole("button", { name: "Undo" }).click();

    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(toast(page, "Deleted Second")).toBeHidden();

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Document Second" })).toBeVisible();
    await openRecent(page, "First");
  });

  test("are deleted only after a question, unless the settings have the editor not ask", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);

    await pickFromDocumentMenu(page, "Delete");

    const question = page.getByRole("alertdialog", { name: "Delete Speedometer?" });

    await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    await expect(page.getByRole("button", { name: "Document Speedometer" })).toBeVisible();

    await pickFromDocumentMenu(page, "Delete");
    await question.getByRole("button", { name: "Delete" }).click();

    await expect(page.getByRole("button", { name: "Document Untitled" })).toBeVisible();

    // With the question turned off in the settings, a project goes at once.
    await addTextDraw(page);
    await renameDocument(page, "Radar");
    await waitUntilSaved(page);

    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("switch", { name: "Ask before deleting a project" }).click();
    await closeSettings(page);
    await pickFromDocumentMenu(page, "Delete");

    await expect(page.getByRole("alertdialog")).toBeHidden();
    await expect(toast(page, "Deleted Radar")).toBeVisible();
  });

  test("start with the target screen and the scope the settings give new things", async ({ page }) => {
    const dialog = await openSettings(page, "Editor");
    const width = dialog.getByRole("textbox", { name: "Default screen width" });
    const height = dialog.getByRole("textbox", { name: "Default screen height" });

    await width.fill("1280");
    await width.press("Enter");
    await height.fill("720");
    await height.press("Enter");
    await closeSettings(page);

    // The project that is open keeps its own screen. The next one starts with the new one.
    expect(await readScreen(page)).toEqual({ width: 1920, height: 1080 });

    await pickFromDocumentMenu(page, /^New project/);

    await expect.poll(async () => readScreen(page)).toEqual({ width: 1280, height: 720 });
  });
});

test.describe("a browser that keeps nothing", () => {
  test("says so in the status bar, and lets the work go on", async ({ page }) => {
    await page.addInitScript("Object.defineProperty(window, \"indexedDB\", { value: undefined, configurable: true });");
    await openEditor(page);

    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps nothing");
    await expect(page.getByRole("alert")).toContainText("Not saved: this browser keeps nothing. Your work is only in this window.");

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
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(await page.evaluate(held)).toBe(false);

    await addTextDraw(page, "Box");

    await expect(saveStatus(page)).toHaveText("Not saved: this browser keeps nothing");
    expect(await page.evaluate(held)).toBe(true);
  });
});
