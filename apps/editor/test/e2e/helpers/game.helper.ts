import type { Locator, Page } from "@playwright/test";
import type { IPoint, IRect } from "@satd/viewport";

import { Buffer } from "node:buffer";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { crc32, deflateSync } from "node:zlib";

import { expect } from "@playwright/test";

import { buildGameFiles } from "../../../src/test/game.ts";
import { waitForDrawing } from "./pixels.helper.ts";
import { openSettings } from "./project.helper.ts";



/*
 * What the end-to-end tests need of a game: a folder of game files made here from nothing, and the way to hand it
 * to the editor like a user. The files are written by the builders the unit tests use (src/test/game.ts):
 * made-up widths and made-up pictures in the formats the game reads. Nothing of the game's own is in them,
 * and no file of the game is anywhere in the repository.
 */

/**
 * @description
 * What the folder of the game is called, as an installation calls it
 */
export const GAME_FOLDER = "GTA San Andreas";

/**
 * @description
 * Write files to a folder of their own under the temporary folder of the system
 *
 * @param files - The bytes of each file, by its path from the folder
 * @param name - What the folder is called
 * @returns The path of the folder
 */
export async function writeFolder(files: ReadonlyMap<string, Uint8Array>, name: string = GAME_FOLDER): Promise<string> {
  const folder = join(await mkdtemp(join(tmpdir(), "satd-e2e-")), name);

  for (const [path, bytes] of files) {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), bytes);
  }

  return folder;
}

/**
 * @description
 * Write the small game folder of the tests: the widths of the glyphs, the two font sheets, the dictionary of the HUD,
 * one sprite library and the pictures of the buttons
 *
 * @returns The path of the folder
 */
export async function writeGameFolder(): Promise<string> {
  return writeFolder(buildGameFiles());
}

/**
 * @description
 * Remove a folder that writeFolder made, with the temporary folder it lies in
 *
 * @param folder - The path of the folder
 * @returns A promise that settles once the folder is gone
 */
export async function removeFolder(folder: string): Promise<void> {
  await rm(dirname(folder), { recursive: true, force: true });
}

/**
 * @description
 * Hand a folder to the editor through the folder input of the settings, the way a user chooses one,
 * and wait for the editor to have read it: it then says what it found, or why it found nothing
 *
 * @param page - The page the editor is on
 * @param folder - The path of the folder
 * @returns The settings dialog, which is left open on the game's files
 */
export async function giveFolder(page: Page, folder: string): Promise<Locator> {
  const dialog = page.getByRole("dialog", { name: "Settings" });

  if (!await dialog.isVisible()) {
    await openSettings(page, "Game files");
  }

  await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(folder);
  await expect(dialog.getByRole("heading", { name: "What was found" }).or(dialog.getByRole("alert"))).toBeVisible();

  return dialog;
}

/**
 * @description
 * Drop a folder or a file on the window, the way a user drags one out of their file manager
 *
 * @param page - The page the editor is on
 * @param path - The path of the folder or the file
 * @param at - Where it is dropped, the middle of the window unless given
 * @returns A promise that settles once it was dropped
 */
export async function dropFolder(page: Page, path: string, at?: IPoint): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const drag = { ...at ?? { x: width / 2, y: height / 2 }, data: { items: [], files: [path], dragOperationsMask: 1 } };

  await session.send("Input.dispatchDragEvent", { type: "dragEnter", ...drag });
  await session.send("Input.dispatchDragEvent", { type: "dragOver", ...drag });
  await expect(page.getByText("Drop project files, prefabs, a script, a picture or your game folder")).toBeVisible();
  await session.send("Input.dispatchDragEvent", { type: "drop", ...drag });
  await session.detach();
}

/**
 * @description
 * Have the directory picker of the browser give a folder. No test can answer the picker itself, so the folder is made
 * in the private file system of the page, whose handles are the browser's own: they are listed, read and kept as any other.
 *
 * @param page - The page the editor is on
 * @param files - The bytes of each file of the folder, by its path from it
 * @returns A promise that settles once the picker gives the folder
 */
export async function giveDirectoryPicker(page: Page, files: ReadonlyMap<string, Uint8Array>): Promise<void> {
  const written = Array.from(files, ([path, bytes]) => [path, Buffer.from(bytes).toString("base64")]);

  await page.evaluate(`(async () => {
    const root = await navigator.storage.getDirectory();
    const game = await root.getDirectoryHandle(${JSON.stringify(GAME_FOLDER)}, { create: true });

    for (const [path, bytes] of ${JSON.stringify(written)}) {
      const names = path.split("/");
      const name = names.pop();
      let folder = game;

      for (const part of names) {
        folder = await folder.getDirectoryHandle(part, { create: true });
      }

      const file = await (await folder.getFileHandle(name, { create: true })).createWritable();

      await file.write(Uint8Array.from(atob(bytes), character => character.charCodeAt(0)));
      await file.close();
    }

    window.showDirectoryPicker = async () => game;
  })()`);
}

/**
 * @description
 * Hand the game folder of the tests to the editor, close the settings and send the toast that says it was read away,
 * so that nothing lies over the stage
 *
 * @param page - The page the editor is on
 * @param folder - The path of the folder
 * @returns A promise that settles once the editor shows the game view with nothing over the stage
 */
export async function playGame(page: Page, folder: string): Promise<void> {
  const dialog = await giveFolder(page, folder);

  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  // It goes by itself after a while, which on a busy machine can be as the button is about to be pressed.
  await page.locator("[data-slot=toast]").getByLabel("Dismiss").click({ timeout: 10_000 }).catch(() => {});
  await expect(page.locator("[data-slot=toast]")).toHaveCount(0);
  await expect(viewStatus(page)).toHaveText(/^Game/);
}

/**
 * @description
 * Find what the status bar says of the view
 *
 * @param page - The page the editor is on
 * @returns What says which view the stage shows
 */
export function viewStatus(page: Page): Locator {
  return page.locator("[data-slot=view-status]");
}

/**
 * @description
 * Find the canvas the game view is painted on
 *
 * @param page - The page the editor is on
 * @returns The canvas, which is hidden while the stage shows the outline view
 */
export function gameCanvas(page: Page): Locator {
  return page.locator("canvas[data-layer=game]");
}

/**
 * @description
 * Read the pixels of a rectangle of the window as the browser shows them: every canvas of the stage, one over the other.
 * The game view is painted on the graphics card, whose canvas holds no pixels to read once it has been shown,
 * so the window is photographed, and the photograph is decoded in the page.
 *
 * @param page - The page the editor is on
 * @param clip - The rectangle to read, in CSS pixels of the window
 * @returns The red, green, blue and alpha of each pixel, row after row, each from 0 to 255
 */
export async function readShown(page: Page, clip: IRect): Promise<Array<number>> {
  await waitForDrawing(page);

  const shot = await page.screenshot({ clip, type: "png", scale: "css", animations: "disabled" });

  return page.evaluate<Array<number>>(`(async () => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(shot.toString("base64"))}), character => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d", { willReadFrequently: true });

    context.drawImage(bitmap, 0, 0);

    return Array.from(context.getImageData(0, 0, bitmap.width, bitmap.height).data);
  })()`);
}

/**
 * @description
 * Write a chunk of a PNG file: how long it is, what it is, what it holds, and the check of the last two
 *
 * @param type - The four letters that say what the chunk is
 * @param data - What the chunk holds
 * @returns The bytes of the chunk
 */
function toChunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const chunk = Buffer.alloc(body.length + 8);

  chunk.writeUInt32BE(data.length, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);

  return chunk;
}

/**
 * @description
 * Make a PNG picture for a test, from nothing: every pixel is the color a function gives for its place
 *
 * @param width - How many pixels wide the picture is
 * @param height - How many pixels tall the picture is
 * @param paint - Gives the red, green, blue and alpha of a pixel, each from 0 to 255
 * @returns The bytes of the PNG file
 */
export function buildPng(width: number, height: number, paint: (x: number, y: number) => readonly [number, number, number, number]): Buffer {
  const header = Buffer.alloc(13);
  const rows = Buffer.alloc(height * (width * 4 + 1));

  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);

  // Eight bits a channel, red, green, blue and alpha, with nothing interlaced.
  header.set([8, 6, 0, 0, 0], 8);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      rows.set(paint(x, y), y * (width * 4 + 1) + 1 + x * 4);
    }
  }

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    toChunk("IHDR", header),
    toChunk("IDAT", deflateSync(rows)),
    toChunk("IEND", new Uint8Array(0)),
  ]);
}
