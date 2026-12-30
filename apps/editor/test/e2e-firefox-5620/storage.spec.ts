import type { Locator, Page } from "@playwright/test";

import { Buffer } from "node:buffer";

import { expect, test } from "@playwright/test";
import { addCustomModel, EMPTY_GAME_CACHE } from "@satd/game";
import { createDocument, createTextDraw, EFont } from "@satd/model";

import { buildDictionary, buildGameFiles, buildSprite } from "../../src/test/game.ts";
import { buildModel, buildModelFiles } from "../../src/test/models.ts";
import { addTextDraw, layer, property } from "./helpers/document.helper.ts";
import { giveFolder, playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromDocumentMenu, renameDocument, toast, waitUntilSaved } from "./helpers/project.helper.ts";



const FILES = new Map([...buildGameFiles(), ...buildModelFiles()]);

/**
 * @description
 * The two files of a custom model of the tests, as a file input is given them
 */
const CHAIR = [
  { name: "chair.dff", mimeType: "application/octet-stream", buffer: Buffer.from(buildModel({ texture: "logo", size: [1, 1, 2] })) },
  { name: "chair.txd", mimeType: "application/octet-stream", buffer: Buffer.from(buildDictionary([buildSprite("logo", 32, [20, 160, 220, 255], [10, 60, 110, 255])])) },
] as const;

let game = "";

/**
 * @description
 * List what a store of the browser holds
 *
 * @param page - The page the editor is on
 * @param store - The store
 * @returns The keys
 */
async function readKeys(page: Page, store: string): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`new Promise((resolve) => {
    const opening = indexedDB.open("satd");

    opening.onsuccess = () => {
      const reading = opening.result.transaction(${JSON.stringify(store)}).objectStore(${JSON.stringify(store)}).getAllKeys();

      reading.onsuccess = () => {
        opening.result.close();
        resolve(reading.result.map(String));
      };
    };
  })`);
}

/**
 * @description
 * List the files the browser keeps that were taken out of the game's archives for models
 *
 * @param page - The page the editor is on
 * @returns The name of each, without where it lies
 */
async function readModels(page: Page): Promise<Array<string>> {
  return (await readKeys(page, "game")).filter(key => key.includes(".img/") && !key.endsWith(".col")).map(key => key.slice(key.lastIndexOf("/") + 1)).toSorted();
}

/**
 * @description
 * Start a project with a preview of a model, and wait until the browser keeps both
 *
 * @param page - The page the editor is on
 * @param name - What to call the project
 * @param model - The number of the model
 * @param file - What one of the files of the model is called
 * @returns A promise that settles once both are kept
 */
async function startWith(page: Page, name: string, model: number, file: string): Promise<void> {
  await addTextDraw(page, "Model preview");
  await property(page, "Model number").fill(String(model));
  await property(page, "Model number").press("Enter");
  await renameDocument(page, name);
  await waitUntilSaved(page);
  await expect.poll(async () => readModels(page)).toContain(file);
}

/**
 * @description
 * Find what a row of the settings says is kept
 *
 * @param dialog - The settings
 * @param name - What the row is of
 * @returns The row
 */
function row(dialog: Locator, name: string): Locator {
  return dialog.locator("[data-slot=storage-row]").filter({ has: dialog.page().getByText(name, { exact: true }) });
}

test.describe("what the browser keeps beside the projects", () => {
  test.beforeAll(async () => {
    game = await writeFolder(FILES);
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await playGame(page, game);
  });

  test("goes with the last project that used it, once that can no longer be brought back, and stays for the others", async ({ page }) => {
    await startWith(page, "Cars", 411, "infernus.dff");
    await pickFromDocumentMenu(page, /^New project/);
    await startWith(page, "Crates", 1500, "test_crate.dff");

    const all = await readModels(page);

    expect(all).toEqual(expect.arrayContaining(["infernus.dff", "infernus.txd", "test_crate.dff", "test_crates.txd"]));

    await pickFromDocumentMenu(page, "Delete");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("button", { name: "Document Cars" })).toBeVisible();

    // It is all there for as long as the toast offers the project back.
    expect(await readModels(page)).toEqual(all);
    await toast(page, "Deleted Crates").getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Document Crates" })).toBeVisible();
    await page.waitForTimeout(2500);
    expect(await readModels(page)).toEqual(all);

    await pickFromDocumentMenu(page, "Delete");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await toast(page, "Deleted Crates").getByLabel("Dismiss").click();

    await expect.poll(async () => readModels(page)).toEqual(["infernus.dff", "infernus.txd"]);
  });

  test("goes with a custom model that is taken out of the project, and not before that can be undone", async ({ page }) => {
    await page.getByRole("button", { name: "Manage custom models" }).click();

    const dialog = page.getByRole("dialog", { name: "Custom models" });

    await dialog.getByRole("spinbutton", { name: "Base number" }).fill("1500");
    await dialog.getByRole("spinbutton", { name: "Base number" }).press("Tab");
    await dialog.getByLabel("The model file and the texture dictionary").setInputFiles([...CHAIR]);
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(dialog.locator("[data-slot=custom-row]")).toContainText("chair");
    expect(await readKeys(page, "customs")).toHaveLength(2);

    await dialog.getByRole("button", { name: "Remove chair" }).click();
    await expect(toast(page, "Removed chair")).toBeVisible();
    expect(await readKeys(page, "customs")).toHaveLength(2);

    await toast(page, "Removed chair").getByLabel("Dismiss").click();
    await expect.poll(async () => (await readKeys(page, "customs")).length).toBe(0);
  });

  test("is told in the settings by what it is and how much, and the models go when the user asks", async ({ page }) => {
    await startWith(page, "Cars", 411, "infernus.dff");

    const dialog = await openSettings(page, "Game files");

    await expect(row(dialog, "Projects")).toContainText("1 project");
    await expect(row(dialog, "Models")).toContainText("files of the models your projects show");
    await expect(dialog.locator("[data-slot=storage-total]")).toHaveText(/^\d+ KB$/);
    await expect(dialog.getByText("Not kept for good")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Let go of what no project uses" })).toHaveCount(0);

    await dialog.getByRole("button", { name: "Let go of the models" }).click();
    await expect(toast(page, "Let go of 2 files of models")).toBeVisible();
    await expect.poll(async () => readModels(page)).toEqual([]);

    // With the folder still at hand the model goes on showing, and is kept again once it is read anew.
    await closeSettings(page);
    await property(page, "Model number").fill("400");
    await property(page, "Model number").press("Enter");
    await expect.poll(async () => readModels(page)).toContain("landstal.dff");
  });

  test("is let go of in one window alone, and the settings say so while another is open", async ({ page, context }) => {
    await startWith(page, "Cars", 411, "infernus.dff");
    await pickFromDocumentMenu(page, /^New project/);
    await startWith(page, "Crates", 1500, "test_crate.dff");

    const other = await context.newPage();

    await other.goto("/");
    await expect(other.locator("footer")).toBeVisible();
    await page.bringToFront();
    await pickFromDocumentMenu(page, "Delete");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await toast(page, "Deleted Crates").getByLabel("Dismiss").click();
    await page.waitForTimeout(2500);
    expect(await readModels(page)).toContain("test_crate.dff");

    const dialog = await openSettings(page, "Game files");

    await dialog.getByRole("button", { name: "Let go of what no project uses" }).click();
    await expect(toast(page, "SATD is open in another window, which may still need it to undo something. Close that one first.")).toBeVisible();

    await other.close();
    await dialog.getByRole("button", { name: "Let go of what no project uses" }).click();
    await expect(toast(page, "Let go of 2 files no project used,")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Let go of what no project uses" })).toHaveCount(0);
    expect(await readModels(page)).toEqual(["infernus.dff", "infernus.txd"]);
  });

  test("can be lost by it: a model whose file is gone says so where it is chosen, and is had back from the folder", async ({ page }) => {
    await startWith(page, "Cars", 411, "infernus.dff");
    await page.evaluate(`new Promise((resolve) => {
      const opening = indexedDB.open("satd");

      opening.onsuccess = () => {
        const transaction = opening.result.transaction("game", "readwrite");

        transaction.objectStore("game").delete("file:models/gta3.img/infernus.dff");
        transaction.oncomplete = () => { opening.result.close(); resolve(); };
      };
    })`);
    await page.reload();
    await layer(page, "TextDraw1").click();

    const note = page.locator("[data-slot=model-note]");

    await expect(note).toContainText("Infernus (411) is not kept in this browser, and your game folder is out of reach.");
    await note.getByRole("button", { name: "Bring the folder back" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await giveFolder(page, game);
    await closeSettings(page);
    await expect(note).toHaveCount(0);
    await expect.poll(async () => readModels(page)).toContain("infernus.dff");
  });

  test("is not all a project from another browser needs: a custom model asks for its files where it is chosen", async ({ page }) => {
    const [shape, textures] = CHAIR;
    const { cache } = addCustomModel({ model: -2000, base: 1500 }, { model: shape.buffer, dictionary: textures.buffer }, EMPTY_GAME_CACHE);
    const [dff, txd] = Array.from(cache.files.values(), ({ size, hash }) => ({ size, hash }));
    const preview = createTextDraw({ id: "a", name: "Chair", font: EFont.PREVIEW });
    const project = {
      version: 1,
      document: createDocument({ name: "Furniture", textdraws: [{ ...preview, textSize: { x: 100, y: 100 }, preview: { ...preview.preview, model: -2000 } }] }),
      editor: { customs: [{ model: -2000, base: 1500, shape: { name: "chair.dff", ...dff }, textures: { name: "chair.txd", ...txd } }], background: { kind: "picture", color: 255 } },
    };

    await page.evaluate(`(() => {
      const transfer = new DataTransfer();

      transfer.items.add(new File([${JSON.stringify(JSON.stringify(project))}], "Furniture.satd.json", { type: "application/json" }));
      window.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
    })()`);

    await expect(toast(page, "The files of the custom model chair (-2000) are not in this browser.").getByRole("button", { name: "Give its files" })).toBeVisible();
    await expect(page.locator("[data-slot=picture-missing]")).toContainText("This browser has no picture for the project, and shows black.");
    await layer(page, "Chair").click();

    const note = page.locator("[data-slot=model-note]");

    await expect(note).toContainText("The files of custom model -2000 are not in this browser.");

    await page.getByRole("tab", { name: "Issues" }).click();
    await expect(page.getByRole("list", { name: "Issues" }).getByRole("button", { name: "Give its files" })).toHaveCount(1);

    // One of the two alone is not enough, and the dialog goes on asking.
    const [first] = await Promise.all([page.waitForEvent("filechooser"), note.getByRole("button", { name: "Give its files" }).click()]);

    await first.setFiles([shape]);
    await expect(toast(page, "chair needs two files, chosen together")).toBeVisible();

    const dialog = page.getByRole("dialog", { name: "Custom models" });

    await expect(dialog.getByRole("heading", { name: "Give the files of model -2000" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();

    const [second] = await Promise.all([page.waitForEvent("filechooser"), note.getByRole("button", { name: "Give its files" }).click()]);

    await second.setFiles([shape, textures]);
    await expect(note).toHaveCount(0);
    expect(await readKeys(page, "customs")).toHaveLength(2);
  });
});
