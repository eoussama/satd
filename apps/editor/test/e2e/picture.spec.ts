import type { Download, Page } from "@playwright/test";

import type { ITestPicture } from "../../src/test/png.ts";

import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont } from "@satd/model";

import { buildGameFiles } from "../../src/test/game.ts";
import { buildModelFiles } from "../../src/test/models.ts";
import { readPng } from "../../src/test/png.ts";
import { layer, setTextDraws } from "./helpers/document.helper.ts";
import { buildPng, playGame, removeFolder, writeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { pullGuide } from "./helpers/guide.helper.ts";
import { openEditor, pickFromDocumentMenu, toast } from "./helpers/project.helper.ts";
import { EVERYTHING, paintReference } from "./helpers/reference.helper.ts";



const SCREEN = { width: 640, height: 448 };

let game = "";

/**
 * @description
 * Read a PNG file back, to the last pixel
 *
 * @param file - The bytes of the file
 * @returns A promise that settles with the picture
 */
async function decode(file: Uint8Array): Promise<ITestPicture> {
  return readPng(file, async bytes => inflateSync(bytes));
}

/**
 * @description
 * Open the dialog that exports the game's screen as a picture, and wait for the picture
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the picture shows
 */
async function openPicture(page: Page): Promise<void> {
  await pickFromDocumentMenu(page, /^Export as a picture/);
  await waitForPicture(page);
}

/**
 * @description
 * Wait for the picture that shows to be the one the options ask for
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once nothing is being painted
 */
async function waitForPicture(page: Page): Promise<void> {
  await expect(page.getByRole("dialog", { name: "Export as a picture" }).getByRole("button", { name: "Download" })).toBeEnabled();
  await expect(page.getByRole("img", { name: "The picture as it is exported" })).toBeVisible();
}

/**
 * @description
 * Download the picture that shows
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with the picture as its file holds it, and with the download
 */
async function download(page: Page): Promise<readonly [picture: ITestPicture, file: Download]> {
  await waitForPicture(page);

  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);

  return [await decode(await readFile(await file.path())), file];
}

test.describe("the export as a picture", () => {
  test.beforeAll(async () => {
    game = await writeGameFolder();
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test("says that there is nothing true to paint without the game's files, and leads to them", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, EVERYTHING);
    await page.keyboard.press("ControlOrMeta+Shift+e");

    const dialog = page.getByRole("dialog", { name: "Export as a picture" });

    await expect(dialog.getByText("There is nothing true to paint yet")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Download" })).toHaveCount(0);

    await dialog.getByRole("button", { name: "Game files" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
  });

  test.describe("with the game's files", () => {
    test.beforeEach(async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await openEditor(page);
      await playGame(page, game);
      await setTextDraws(page, EVERYTHING);
    });

    test("is the target screen, every pixel as the reference painter gives it", async ({ page }) => {
      await openPicture(page);

      const [picture, file] = await download(page);

      expect(file.suggestedFilename()).toBe("Untitled.png");
      expect([picture.width, picture.height]).toEqual([640, 448]);
      expect(Buffer.from(picture.pixels).equals(Buffer.from(await paintReference(EVERYTHING, SCREEN)))).toBe(true);
    });

    test("has none of the guides that lie over the canvas in it", async ({ page }) => {
      await pullGuide(page, "left", { x: 100, y: 200 });
      await pullGuide(page, "top", { x: 200, y: 100 });
      await openPicture(page);

      const [picture] = await download(page);

      expect(Buffer.from(picture.pixels).equals(Buffer.from(await paintReference(EVERYTHING, SCREEN)))).toBe(true);
    });

    test("is laid out anew at a multiple of the canvas, and see-through without the background", async ({ page }) => {
      await openPicture(page);
      await page.getByRole("combobox", { name: "Size" }).click();
      await page.getByRole("option", { name: "1280 × 896" }).click();
      await page.getByRole("switch", { name: "Background" }).click();
      await expect(page.getByText(/^Untitled\.png, 1280 × 896,/)).toBeVisible();

      const [picture] = await download(page);

      expect([picture.width, picture.height]).toEqual([1280, 896]);
      expect([...picture.pixels.slice(0, 4)]).toEqual([0, 0, 0, 0]);
      expect(Buffer.from(picture.pixels).equals(Buffer.from(await paintReference(EVERYTHING, { width: 1280, height: 896 }, { color: 0 })))).toBe(true);
    });

    test("is of the bounds of the selection when that is asked for", async ({ page }) => {
      await layer(page, "Chit").click();
      await openPicture(page);
      await page.getByRole("dialog", { name: "Export as a picture" }).getByRole("button", { name: "Selection" }).click();
      await expect(page.getByText(/^Untitled\.png, 48 × 48,/)).toBeVisible();

      const [picture] = await download(page);
      const screen = await paintReference(EVERYTHING, SCREEN);
      const row = (y: number): Array<number> => [...screen.slice(((60 + y) * 640 + 480) * 4, ((60 + y) * 640 + 528) * 4)];

      expect([picture.width, picture.height]).toEqual([48, 48]);
      expect([...picture.pixels]).toEqual(Array.from({ length: 48 }, (_, y) => row(y)).flat());
    });

    test("goes to the clipboard as a picture", async ({ page }) => {
      await openPicture(page);
      await page.getByRole("dialog", { name: "Export as a picture" }).getByRole("button", { name: "Copy", exact: true }).click();
      await expect(toast(page, "Copied the picture")).toBeVisible();

      const copied = await page.evaluate<{ width: number; height: number; pixel: Array<number> }>(`(async () => {
        const [item] = await navigator.clipboard.read();
        const bitmap = await createImageBitmap(await item.getType("image/png"));
        const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");

        context.drawImage(bitmap, 0, 0);

        return { width: bitmap.width, height: bitmap.height, pixel: Array.from(context.getImageData(420, 80, 1, 1).data) };
      })()`);
      const at = (80 * 640 + 420) * 4;

      expect(copied).toEqual({ width: 640, height: 448, pixel: [...(await paintReference(EVERYTHING, SCREEN)).slice(at, at + 4)] });
    });

    test("has the picture the project is laid over behind the TextDraws, and the color of one laid over a color", async ({ page }) => {
      await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'color', color: 0x2A3550FF })");
      await openPicture(page);

      const [colored] = await download(page);

      expect(Buffer.from(colored.pixels).equals(Buffer.from(await paintReference(EVERYTHING, SCREEN, { color: 0x2A3550FF })))).toBe(true);

      await page.keyboard.press("Escape");
      await page.getByRole("combobox", { name: "Background" }).click();
      await page.getByRole("option", { name: "Picture" }).click();

      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Choose", exact: true }).click()]);

      await chooser.setFiles({ name: "server.png", mimeType: "image/png", buffer: buildPng(640, 448, () => [42, 53, 80, 255]) });
      await expect(page.getByText("server.png")).toBeVisible();
      await openPicture(page);

      const [laid] = await download(page);

      expect(Buffer.from(laid.pixels).equals(Buffer.from(colored.pixels))).toBe(true);
    });

    test("leaves out a model preview and a sprite the game does not have, and says so", async ({ page }) => {
      await page.evaluate(`window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws: document.textdraws.slice(6, 8).map((textdraw, index) => ({ ...textdraw, ...(index === 0 ? { font: 5 } : { text: "ld_none:thing" }) })) }))`);
      await openPicture(page);

      await expect(page.getByRole("region", { name: "Left out, or not exact" }).getByRole("listitem")).toHaveText([/ld_none\.txd is not in the game folder/, /cannot be shown: your game folder has no models\/gta3\.img/]);
    });
  });

  test("has the model previews as the game renders them, at the size of the picture, whether the canvas has rendered them or not", async ({ page }) => {
    const files = new Map([...buildGameFiles(), ...buildModelFiles()]);
    const folder = await writeFolder(files);
    const look = { rotation: { x: -15, y: 0, z: -35 }, zoom: 1, vehicleColors: [3, 1] as const };
    const car = createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, position: { x: 40, y: 40 }, textSize: { x: 256, y: 200 }, backgroundColor: 0x20304080, preview: { model: 411, ...look } });
    const cars = [car, { ...car, id: "tinted", name: "Tinted", position: { x: 320, y: 60 }, color: 0xFF8040C0, preview: { ...car.preview, zoom: 0.8 } }];

    // Each picture is rendered in the browser and by the packages, and is compared in full.
    test.slow();
    await openEditor(page);
    await playGame(page, folder);
    await setTextDraws(page, cars);
    await openPicture(page);

    const [picture] = await download(page);
    const expected = await paintReference(cars, SCREEN, { files });

    expect(Buffer.from(picture.pixels).equals(Buffer.from(expected))).toBe(true);
    expect(new Set(Array.from({ length: expected.length / 4 }, (_, index) => expected.slice(index * 4, index * 4 + 3).join(" "))).size).toBeGreaterThan(20);
    await expect(page.getByRole("region", { name: "Left out, or not exact" })).toHaveCount(0);
    await removeFolder(folder);
  });
});
