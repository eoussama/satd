import type { IGameFile } from "@satd/game";
import type { IPreviewCommand } from "@satd/layout";

import { findGameFolder, loadPreview } from "@satd/game";
import { ECommandKind } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { buildModelFiles } from "./models.ts";



/**
 * @description
 * Where the pixel in the middle of a preview's picture starts
 */
const MIDDLE = (128 * 256 + 128) * 4;

/**
 * @description
 * Make the command that paints a preview
 *
 * @param model - The number of its model
 * @returns The command
 */
function command(model: number): IPreviewCommand {
  return {
    kind: ECommandKind.PREVIEW,
    textdrawId: "a",
    rectangle: { left: 0, top: 0, right: 8, bottom: 8 },
    preview: { model, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] },
    backgroundColor: 0x000000FF,
    color: 0xFFFFFFFF,
  };
}

describe("the models of the tests", () => {
  const folder = findGameFolder(Array.from(buildModelFiles(), ([path, bytes]): IGameFile => ({
    path: `GTA San Andreas/${path}`,
    size: bytes.length,
    read: async (offset = 0, length = bytes.length - offset) => bytes.slice(offset, offset + length),
  })));

  it("should each be read and drawn by the packages with nothing wrong with it", async () => {
    for (const model of [7, 346, 400, 411, 1500, 18631, 18632]) {
      const { picture, issues, problems } = await loadPreview(folder, command(model));

      expect([model, issues, problems]).toEqual([model, [], []]);
      // The middle of the picture is the front of the model, and its corner the background.
      expect([model, picture?.pixels.slice(0, 4)]).toEqual([model, Uint8Array.from([0, 0, 0, 255])]);
      expect([model, picture?.pixels[MIDDLE]]).not.toEqual([model, 0]);
    }
  });
});
