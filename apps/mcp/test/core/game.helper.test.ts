import { chmod, mkdir, mkdtemp, rename, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { createStandIn, openGame } from "../../src/core/game.helper.ts";
import { paintScreen } from "../../src/core/paint.helper.ts";
import { placeAll } from "../../src/core/place.helper.ts";
import { parseScreen } from "../../src/core/screen.helper.ts";
import { buildGame } from "../builders/game.builder.ts";



const SCREEN = parseScreen("a { text: \"Hello\"; position: 20 20; }\nb { font: 4; text: \"hud:radar_cash\"; position: 320 200; text-size: 40 50; color: #FFFFFF; }\nc { font: 4; text: \"hud:radar_gym\"; position: 400 200; text-size: 40 50; }\nd { font: 5; preview-model: 411; position: 100 200; text-size: 80 80; color: #FFFFFF; background-color: #00000000; }");

/**
 * @description
 * Get the color of a pixel of a screen of 640 by 448
 *
 * @param pixels - The pixels
 * @param x - Where it is across
 * @param y - Where it is down
 * @returns Its red, green and blue
 */
function at(pixels: Uint8Array, x: number, y: number): Array<number> {
  return Array.from(pixels.subarray((y * 640 + x) * 4, (y * 640 + x) * 4 + 3));
}

describe("openGame", () => {
  it("should draw with the files of the folder, and say what is not there", async () => {
    const game = await openGame(await buildGame());

    expect(game.problem).toBeNull();
    expect(game.folder).not.toBeNull();

    const { notes, pixels } = await paintScreen(SCREEN.document, game, { width: 640, height: 448 });

    expect(at(pixels, 340, 225)).toEqual([255, 0, 0]);
    expect(notes).toEqual([expect.stringContaining("hud:radar_gym"), expect.stringMatching(/^Model 411 shows as a plain shape/)]);
  });

  it.skipIf(process.getuid?.() === 0 || process.platform === "win32")("should draw with the rest where a folder of the game cannot be read, and say so of the game itself", async () => {
    const folder = await buildGame();

    await mkdir(join(folder, "models/closed"), { mode: 0o000 });
    await expect(openGame(folder)).resolves.toMatchObject({ problem: null });
    await chmod(folder, 0o000);
    await expect(openGame(folder)).resolves.toMatchObject({ folder: null, problem: `The folder ${folder} cannot be read.` });
    await chmod(folder, 0o700);
  });

  it.skipIf(process.platform === "win32")("should draw with folders and files that are only linked into the game, also with one that leads back", async () => {
    const [folder, disk] = [await buildGame(), await mkdtemp(join(tmpdir(), "satd-disk-"))];

    await rename(join(folder, "models"), join(disk, "models"));
    await rename(join(disk, "models/fonts.txd"), join(disk, "fonts.txd"));
    await symlink(join(disk, "fonts.txd"), join(disk, "models/fonts.txd"));
    await symlink(join(disk, "models"), join(folder, "models"));
    await symlink(folder, join(disk, "models/back"));
    await symlink(join(disk, "gone"), join(disk, "models/gone.txd"));

    await expect(openGame(folder)).resolves.toMatchObject({ problem: null });
  });

  it("should measure with the letters of the folder, which are as wide as its file says", async () => {
    const [real] = placeAll(SCREEN.document, await openGame(await buildGame()));
    const [standIn] = placeAll(SCREEN.document, createStandIn());

    expect(real?.letters?.width).toBeGreaterThan((standIn?.letters?.width ?? 0) * 1.3);
  });

  it("should draw without one, and say so", async () => {
    const game = await openGame(undefined);

    expect(game).toMatchObject({ folder: null, problem: null });

    const { notes, pixels } = await paintScreen(SCREEN.document, game, { width: 640, height: 448 });

    expect(notes[0]).toMatch(/^Drawn without the game's files/);
    expect(notes.join(" ")).toContain("hud:radar_cash, hud:radar_gym");
    // The model is the shape of a car, over whatever is behind: its background is see-through.
    expect(at(pixels, 140, 245)).toEqual([170, 180, 200]);
    expect(at(pixels, 104, 204)).toEqual(at(pixels, 90, 204));
  });

  it("should not draw with a game whose letters cannot be read, which would show a screen without any", async () => {
    const folder = await buildGame();

    await writeFile(join(folder, "models/fonts.txd"), "nothing of that kind");
    await expect(openGame(folder)).resolves.toMatchObject({ folder: null, problem: expect.stringContaining("The letters in models/fonts.txd") as string });
  });

  it("should say what is wrong with a folder that is none, and go on without", async () => {
    await expect(openGame("/nowhere/at/all")).resolves.toMatchObject({ folder: null, problem: "There is no folder at /nowhere/at/all." });
    await expect(openGame(import.meta.dirname)).resolves.toMatchObject({ folder: null, problem: expect.stringContaining("is not the folder of GTA San Andreas") as string });
  });
});
