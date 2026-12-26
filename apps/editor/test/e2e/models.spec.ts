import type { Locator, Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { Buffer } from "node:buffer";

import { expect, test } from "@playwright/test";
import { addCustomModel, EMPTY_GAME_CACHE } from "@satd/game";
import { createTextDraw, EFont } from "@satd/model";

import { buildDictionary, buildGameFiles, buildSprite } from "../../src/test/game.ts";
import { buildModel, buildModelFiles } from "../../src/test/models.ts";
import { layer, property, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { giveDirectoryPicker, giveFolder, playGame, removeFolder, viewStatus, writeFolder } from "./helpers/game.helper.ts";
import { expectPainted, SCREEN, show } from "./helpers/paint.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromDocumentMenu, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { paintReference } from "./helpers/reference.helper.ts";



/**
 * @description
 * The game folder of the tests with everything a model preview is made from
 */
const FILES = new Map([...buildGameFiles(), ...buildModelFiles()]);

/**
 * @description
 * A preview that shows the picture of its model pixel for pixel on the screen of the tests: it is as large as the picture is
 */
const CAR = createTextDraw({
  id: "car",
  name: "Car",
  font: EFont.PREVIEW,
  position: { x: 40, y: 40 },
  textSize: { x: 256, y: 256 },
  backgroundColor: 0x203040FF,
  color: 0xFFFFFFFF,
  preview: { model: 411, rotation: { x: -15, y: 0, z: -35 }, zoom: 1, vehicleColors: [3, 1] },
});

/**
 * @description
 * The two files of a custom model of the tests
 */
const CHAIR = {
  model: buildModel({ texture: "logo", size: [1.2, 1.2, 2], colors: [[255, 255, 255, 255], [220, 220, 220, 255], [180, 180, 180, 255]] }),
  dictionary: buildDictionary([buildSprite("logo", 32, [20, 160, 220, 255], [10, 60, 110, 255])]),
};

let game = "";

/**
 * @description
 * Make a file for a file input
 *
 * @param name - What the file is called
 * @param bytes - What it holds
 * @returns The file
 */
function toFile(name: string, bytes: Uint8Array): { name: string; mimeType: string; buffer: Buffer } {
  return { name, mimeType: "application/octet-stream", buffer: Buffer.from(bytes) };
}

/**
 * @description
 * Wait for the window to show the document as the packages paint it now, with nothing selected
 *
 * @param page - The page the editor is on
 * @param clip - Where the game's screen is in the window
 * @returns A promise that settles once the window shows it
 */
async function expectDocument(page: Page, clip: IRect): Promise<void> {
  await page.evaluate("window.__SATD__.document.getState().select([])");
  await page.mouse.move(8, 8);
  await expectPainted(page, clip, await paintReference(await readTextDraws(page), SCREEN, { files: FILES }));
}

/**
 * @description
 * Find the picker of the models, which is open
 *
 * @param page - The page the editor is on
 * @returns The dialog
 */
function picker(page: Page): Locator {
  return page.getByRole("dialog", { name: "Pick a model" });
}

/**
 * @description
 * Open the picker of the models of the selected TextDraw
 *
 * @param page - The page the editor is on
 * @returns The dialog
 */
async function openPicker(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: /^Pick a model: / }).click();
  await expect(picker(page)).toBeVisible();

  return picker(page);
}

/**
 * @description
 * Find what is said of the picture of the selected preview
 *
 * @param page - The page the editor is on
 * @returns The note
 */
function modelNote(page: Page): Locator {
  return page.locator("[data-slot=model-note]");
}

/**
 * @description
 * Give the custom model of the tests to the project, in the dialog that is open
 *
 * @param page - The page the editor is on
 * @param button - What the button that sends the form is called
 * @returns A promise that settles once the project has the model
 */
async function giveChair(page: Page, button: string): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "Custom models" });

  await dialog.getByLabel("The model file and the texture dictionary").setInputFiles([toFile("chair.dff", CHAIR.model), toFile("chair.txd", CHAIR.dictionary)]);
  await dialog.getByRole("button", { name: button }).click();
  await expect(dialog.locator("[data-slot=custom-row]")).toContainText("chair");
  await expect(dialog.getByRole("button", { name: "Give its files" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
}

test.describe("the models of the game", () => {
  test.beforeAll(async () => {
    game = await writeFolder(FILES);
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("show in the game view pixel for pixel as @satd/preview renders them, through a change of model, colors and rotation", async ({ page }) => {
    // Each picture is rendered in the browser and by the packages, and is compared in full.
    test.slow();
    await playGame(page, game);

    const clip = await show(page, [CAR]);
    const expected = await paintReference([CAR], SCREEN, { files: FILES });

    await expectPainted(page, clip, expected);

    // The vehicle has the colors of the test, so what is compared is a picture of it and no empty rectangle.
    const colors = new Set(Array.from({ length: expected.length / 4 }, (_, index) => expected.slice(index * 4, index * 4 + 3).join(" ")));

    expect(colors.size).toBeGreaterThan(20);

    await layer(page, "Car").click();
    await page.getByRole("button", { name: "Pick vehicle color 1" }).click();
    await page.getByRole("option", { name: "126", exact: true }).click();
    await page.keyboard.press("Escape");
    expect((await readTextDraws(page))[0]?.preview.vehicleColors).toEqual([126, 1]);
    await expectDocument(page, clip);

    await layer(page, "Car").click();
    await page.getByRole("button", { name: "Side, turn it to its side" }).click();
    expect((await readTextDraws(page))[0]?.preview.rotation).not.toEqual(CAR.preview.rotation);
    await expectDocument(page, clip);

    for (const [search, model] of [["landst", 400], ["male01", 7], ["fishing", 18632], ["1500", 1500]] as const) {
      await layer(page, "Car").click();

      const dialog = await openPicker(page);

      await dialog.getByRole("searchbox").fill(search);
      await dialog.locator("[data-slot=model-tile]").first().click();
      await expect(dialog).toBeHidden();
      expect((await readTextDraws(page))[0]?.preview.model).toBe(model);
      await expectDocument(page, clip);
    }
  });

  test("turn under the pointer in the panel, as one step, and come nearer with the wheel", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, [CAR]);

    await layer(page, "Car").click();

    const view = page.getByRole("application", { name: /^Infernus \(411\), turned -15, 0, -35/ });
    const box = await view.boundingBox() ?? { x: 0, y: 0, width: 0, height: 0 };
    const steps = await readSteps(page);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 10, { steps: 6 });
    await page.mouse.up();

    const [turned] = await readTextDraws(page);

    expect(turned?.preview.rotation).not.toEqual(CAR.preview.rotation);
    expect(turned?.preview.rotation.y).toBe(0);
    expect(await readSteps(page)).toBe(steps + 1);
    await expectDocument(page, clip);

    await page.keyboard.press("ControlOrMeta+z");
    expect((await readTextDraws(page))[0]?.preview.rotation).toEqual(CAR.preview.rotation);

    await layer(page, "Car").click();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -300);
    await expect.poll(async () => (await readTextDraws(page))[0]?.preview.zoom ?? 1).toBeLessThan(1);
    await expectDocument(page, clip);
  });

  test("are picked by kind, by name and by number, with pictures of them, and a number still can be typed", async ({ page }) => {
    await playGame(page, game);
    await show(page, [CAR]);
    await layer(page, "Car").click();

    const dialog = await openPicker(page);
    const kinds = dialog.getByRole("navigation", { name: "Kinds of model" });

    await expect(dialog.getByRole("button", { name: "Infernus 411" })).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.locator("[data-slot=model-tile][aria-label='Infernus 411'] canvas")).toBeVisible();

    await kinds.getByRole("button", { name: /^Skins/ }).click();
    await expect(dialog.getByRole("button", { name: / 7$/ })).toBeVisible();

    await dialog.getByRole("searchbox").fill("1500");
    await expect(dialog.getByRole("button", { name: "test_crate 1500" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    expect((await readTextDraws(page))[0]?.preview.model).toBe(1500);

    // What is no vehicle has no colors to choose, once none is set.
    await property(page, "Model number").fill("400");
    await page.keyboard.press("Enter");
    expect((await readTextDraws(page))[0]?.preview.model).toBe(400);
    await expect(page.getByRole("button", { name: /^Pick a model: Landstalker/ })).toBeVisible();
  });

  test("are found with the rest of the folder, and only what tells of them is kept, for they are read where they lie", async ({ page }) => {
    const dialog = await giveFolder(page, game);

    await expect(dialog.locator("[data-slot=game-part]", { hasText: "models/gta3.img" })).toHaveAttribute("data-state", /found|partial/);
    expect(await page.evaluate<Array<string>>(`new Promise((resolve) => {
      const opening = indexedDB.open("satd");

      opening.onsuccess = () => {
        const reading = opening.result.transaction("game").objectStore("game").getAllKeys();

        reading.onsuccess = () => resolve(reading.result.map(String));
      };
    })`)).not.toContainEqual(expect.stringMatching(/\.img$/));
  });

  test("show on a later visit with no folder, and a new one asks for the folder where it is chosen and among the issues", async ({ page }) => {
    // It takes in the game twice and paints it three times, which a busy machine needs more than the usual time for.
    test.slow();

    await playGame(page, game);

    const clip = await show(page, [CAR]);

    await expectPainted(page, clip, await paintReference([CAR], SCREEN, { files: FILES }));
    await waitUntilSaved(page);
    // What the document uses is kept a moment after it shows.
    await expect.poll(async () => page.evaluate<number>(`new Promise((resolve) => {
      const opening = indexedDB.open("satd");

      opening.onsuccess = () => {
        const reading = opening.result.transaction("game").objectStore("game").getAllKeys();

        reading.onsuccess = () => resolve(reading.result.filter(key => String(key).includes("infernus")).length);
      };
    })`)).toBeGreaterThan(0);

    await page.reload();
    await expect(viewStatus(page)).toHaveText(/^Game/);
    await expectPainted(page, clip, await paintReference([CAR], SCREEN, { files: FILES }));

    await layer(page, "Car").click();

    const field = property(page, "Model number");

    await field.fill("400");
    await field.press("Enter");

    const said = "Landstalker (400) is not kept in this browser, and your game folder is out of reach. Bring the folder back to show it.";

    await expect(modelNote(page)).toContainText(said);
    await page.getByRole("tab", { name: "Issues" }).click();
    await expect(page.getByRole("list", { name: "Issues" }).getByText(said)).toHaveCount(1);

    const back = page.getByRole("list", { name: "Issues" }).getByRole("button", { name: "Bring the folder back", exact: true });
    const [words, button] = await Promise.all([page.getByRole("list", { name: "Issues" }).getByText(said).boundingBox(), back.boundingBox()]);

    // It stands under what is said, and not over the last line of it.
    expect(button?.y).toBeGreaterThanOrEqual((words?.y ?? 0) + (words?.height ?? Infinity));

    // The folder came through an input, which gives no way back into it, so the settings ask for it.
    await modelNote(page).getByRole("button", { name: "Bring the folder back" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await giveFolder(page, game);
    await closeSettings(page);
    await expect(modelNote(page)).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Issues" }).getByText(said)).toHaveCount(0);
    await expectDocument(page, clip);
  });

  test("come back with one click where the browser kept a handle of the folder", async ({ page }) => {
    // The browser asks again on a later visit before it lets the page into the folder.
    await page.addInitScript(`
      let let_in = false;

      FileSystemHandle.prototype.queryPermission = async () => let_in ? "granted" : "prompt";
      FileSystemHandle.prototype.requestPermission = async () => {
        let_in = true;

        return "granted";
      };
    `);
    await giveDirectoryPicker(page, FILES);

    const dialog = await openSettings(page, "Game files");

    await dialog.getByRole("button", { name: "Pick folder" }).click();
    await expect(dialog.getByRole("heading", { name: "What was found" })).toBeVisible();
    await closeSettings(page);
    await page.reload();
    await expect(viewStatus(page)).toHaveText(/^Game/);

    const clip = await show(page, [CAR]);

    await layer(page, "Car").click();
    await modelNote(page).getByRole("button", { name: "Bring the folder back" }).click();
    await expect(modelNote(page)).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectDocument(page, clip);

    // A picker that is open on a later visit shows what it lacked once the folder is back.
    await waitUntilSaved(page);
    await page.reload();
    await expect(viewStatus(page)).toHaveText(/^Game/);
    await layer(page, "Car").click();

    const models = await openPicker(page);

    await models.getByRole("searchbox").fill("landst");
    await models.getByRole("button", { name: "Bring the folder back" }).click();
    await expect(models.locator("[data-slot=model-tile][aria-label='Landstalker 400'] canvas")).toBeVisible();
  });

  test("are drawn in outline with their names from a folder without archives, which is said", async ({ page }) => {
    const small = await writeFolder(buildGameFiles());

    try {
      await playGame(page, small);
      await show(page, [CAR]);
      await layer(page, "Car").click();

      const said = "Infernus (411) cannot be shown: your game folder has no models/gta3.img, which the models are in.";

      await expect(modelNote(page)).toHaveText(said);
      await expect(modelNote(page).getByRole("button")).toHaveCount(0);
      await page.getByRole("tab", { name: "Issues" }).click();
      await expect(page.getByRole("list", { name: "Issues" }).getByText(said)).toHaveCount(1);

      const settings = await openSettings(page, "Game files");

      await expect(settings.locator("[data-slot=game-part]", { hasText: "models/gta3.img" })).toHaveAttribute("data-state", "missing");
    }
    finally {
      await removeFolder(small);
    }
  });

  test("can be the project's own: a custom model is checked, drawn, duplicated, named in the file and asked for elsewhere", async ({ page, browser }, testInfo) => {
    test.slow();

    const chair: ITextDraw = { ...CAR, id: "chair", name: "Chair", preview: { ...CAR.preview, model: -2000 } };
    const logo = createTextDraw({ id: "logo", name: "Logo", font: EFont.SPRITE, text: "mdl-2000:logo", position: { x: 320, y: 40 }, textSize: { x: 128, y: 128 }, color: 0xFFFFFFFF });
    const { cache } = addCustomModel({ model: -2000, base: 1500 }, CHAIR, EMPTY_GAME_CACHE);
    const expected = await paintReference([chair, logo], SCREEN, { files: FILES, cache });

    await playGame(page, game);

    const clip = await show(page, [chair, logo]);

    await layer(page, "Chair").click();
    await expect(modelNote(page)).toHaveText("The project has no custom model -2000. The game shows a placeholder for a model it does not have.");

    // The picker leads to where custom models are added.
    await (await openPicker(page)).getByRole("button", { name: "Custom models" }).click();

    const dialog = page.getByRole("dialog", { name: "Custom models" });
    const input = dialog.getByLabel("The model file and the texture dictionary");

    await dialog.getByRole("spinbutton", { name: "Number", exact: true }).fill("-2000");
    await dialog.getByRole("spinbutton", { name: "Base number" }).fill("411");
    await dialog.getByRole("spinbutton", { name: "Base number" }).press("Tab");
    await input.setInputFiles([toFile("chair.dff", CHAIR.dictionary), toFile("chair.txd", CHAIR.dictionary)]);
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(dialog.getByRole("alert")).toContainText("The model file of custom model -2000 is not one the game reads.");

    await input.setInputFiles([toFile("chair.dff", CHAIR.model)]);
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(/^infernus \(411\) is no object of the map\./i);

    await dialog.getByRole("spinbutton", { name: "Base number" }).fill("1500");
    await dialog.getByRole("spinbutton", { name: "Base number" }).press("Tab");
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(dialog.locator("[data-slot=custom-row]")).toContainText("Object based on test_crate (1500)");
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await expectPainted(page, clip, expected);

    // Taken out and brought back, it is drawn again in the place of the placeholder.
    await page.getByRole("button", { name: "Manage custom models" }).click();
    await dialog.getByRole("button", { name: "Remove chair" }).click();
    await expect(dialog.locator("[data-slot=custom-row]")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Close" }).click();
    await layer(page, "Chair").click();
    await expect(modelNote(page)).toHaveText(/^The project has no custom model -2000\./);
    await toast(page, "Removed chair").getByText("Undo", { exact: true }).click();
    await expect(modelNote(page)).toHaveCount(0);
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await expectPainted(page, clip, expected);

    // The sprite picker offers the dictionary of the model.
    await layer(page, "Logo").click();
    await page.getByRole("button", { name: "Pick a sprite" }).click();
    await expect(page.getByRole("dialog", { name: "Pick a sprite" }).getByRole("button", { name: /^mdl-2000:logo/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("dialog", { name: "Pick a sprite" }).getByRole("button", { name: "Close" }).click();

    // A copy of the project has the model as well, on a later visit too.
    await pickFromDocumentMenu(page, "Duplicate");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click({ button: "middle" });
    await expect(page.locator("[data-area=tabs]")).toHaveCount(0);
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await expectPainted(page, clip, expected);
    await page.reload();
    await expect(viewStatus(page)).toHaveText(/^Game/);
    await expectPainted(page, clip, expected);

    // The file of the project names the model, and a browser that never had its files asks for them.
    const path = testInfo.outputPath("chair.satd.json");
    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    await download.saveAs(path);

    const elsewhere = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    const other = await elsewhere.newPage();

    await withoutFilePickers(other);
    await openEditor(other);
    await playGame(other, game);
    await other.getByRole("button", { name: /^Document/ }).click();

    const [chooser] = await Promise.all([other.waitForEvent("filechooser"), other.getByRole("menuitem", { name: /^Open file/ }).click()]);

    await chooser.setFiles(path);
    await expect(toast(other, "The files of the custom model chair (-2000) are not in this browser.")).toBeVisible();
    await toast(other, "The files of the custom model").getByRole("button", { name: "Give its files" }).click();
    await expect(other.getByRole("dialog", { name: "Custom models" }).getByRole("heading", { name: "Give the files of model -2000" })).toBeVisible();
    await giveChair(other, "Give files");
    await expect(other.locator("[data-slot=toast]")).toHaveCount(0);
    await other.evaluate("window.__SATD__.document.getState().select([])");
    await other.mouse.move(8, 8);
    await expectPainted(other, clip, expected);
    await elsewhere.close();
  });

  test("give their weapons' icons to sprites", async ({ page }) => {
    const icon = createTextDraw({ id: "icon", name: "Icon", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 40, y: 40 }, textSize: { x: 128, y: 128 }, color: 0xFFFFFFFF });

    await playGame(page, game);

    const clip = await show(page, [icon]);

    await layer(page, "Icon").click();
    await page.getByRole("button", { name: "Pick a sprite" }).click();

    const dialog = page.getByRole("dialog", { name: "Pick a sprite" });

    await dialog.getByRole("button", { name: /^Weapon icons/ }).click();
    await dialog.getByRole("button", { name: /^colt45:colt45icon/ }).click();
    expect((await readTextDraws(page))[0]?.text).toBe("colt45:colt45icon");
    await expectDocument(page, clip);
  });
});
