import type { IPreviewCommand } from "@satd/layout";
import type { IPreview } from "@satd/model";

import { ECommandKind } from "@satd/layout";
import { EGeometryFlag } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { collectPreviews, renderPreview } from "../../src/helpers/preview.helper.ts";
import { buildClump, buildFrame, buildMaterial, buildSquare } from "../builders/clump.builder.ts";
import { buildObject, buildVehicle } from "../builders/definition.builder.ts";
import { buildSource } from "../builders/source.builder.ts";
import { listDrawn, readPixel } from "../builders/target.builder.ts";



/**
 * @description
 * A square of four units a side, tinted orange by its material, which gives back half of the ambient light
 */
const PANEL = buildSquare(2, { flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE, materials: [buildMaterial({ color: { red: 200, green: 100, blue: 0, alpha: 255 }, ambient: 0.5 })] });
const CLUMP = buildClump([buildFrame("panel"), buildFrame("chassis", 0)], [PANEL], undefined);

/**
 * @description
 * Build the command of a display list that paints a model preview
 *
 * @param textdrawId - The id of its TextDraw
 * @param preview - What differs from a preview with no rotation at a zoom of 2560, which stands an object
 * with no collision data 256 units away
 * @param backgroundColor - The background color of the TextDraw
 * @returns The command
 */
function buildCommand(textdrawId: string, preview: Partial<IPreview> = {}, backgroundColor: number = 0x10203040): IPreviewCommand {
  return {
    kind: ECommandKind.PREVIEW,
    textdrawId,
    rectangle: { left: 0, top: 0, right: 64, bottom: 64 },
    preview: { model: 1337, rotation: { x: 0, y: 0, z: 0 }, zoom: 2560, vehicleColors: [-1, -1], ...preview },
    backgroundColor,
    color: 0xFFFFFFFF,
  };
}

describe("renderPreview", () => {
  it("should give the picture under the id of the TextDraw, cleared to its background color with the model drawn on it", () => {
    const { name, picture, issues } = renderPreview(buildCommand("gCrate"), { kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) }, buildSource(CLUMP));

    expect(name).toBe("gCrate");
    expect(issues).toEqual([]);
    expect(picture?.width).toBe(256);
    expect(picture?.height).toBe(256);
    expect(readPixel(picture ?? { pixels: new Uint8Array(0) }, 0, 0)).toEqual([0x10, 0x20, 0x30, 0x40]);

    // The square is 256 units away, where a unit is a pixel. It gives half of the light back, and the game
    // adds a twentieth to the client's light at midday.
    expect(listDrawn(picture ?? { pixels: new Uint8Array(0) }, [0x10, 0x20, 0x30, 0x40])).toHaveLength(16);
    expect(readPixel(picture ?? { pixels: new Uint8Array(0) }, 128, 128)).toEqual([105, 53, 0, 255]);
  });

  it("should give a model whose files were not found its background color alone, and say so", () => {
    const { picture, issues } = renderPreview(buildCommand("gCrate"), { kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) }, null);

    expect(listDrawn(picture ?? { pixels: new Uint8Array(0) }, [0x10, 0x20, 0x30, 0x40])).toEqual([]);
    expect(picture?.pixels).toHaveLength(256 * 256 * 4);
    expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_MODEL, subject: "crate" }]);
  });

  it("should give no picture for a model number the client never renders", () => {
    expect(renderPreview(buildCommand("gNothing", { model: 612 }), { kind: EPreviewKind.NONE, model: 612, definition: null }, null)).toEqual({
      name: "gNothing",
      picture: null,
      issues: [{ problem: EPreviewProblem.NOT_RENDERED, subject: "612" }],
    });
  });

  it("should draw the model in the state of the game that is handed in", () => {
    const none = { red: 0, green: 0, blue: 0 };
    const half = { red: 0.5, green: 0.5, blue: 0.5 };
    const subject = { kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) } as const;
    const command = buildCommand("gCar", { model: 411, zoom: 64 });
    const plain = renderPreview(command, subject, buildSource(CLUMP), { ambient: none, entityAmbient: none, sun: 0, night: 0 });
    const lit = renderPreview(command, subject, buildSource(CLUMP), { ambient: { red: 1, green: 0.7, blue: 0.5 }, entityAmbient: half, sun: 0, night: 0 });

    // A vehicle with no collision data stands a unit away, times the zoom: near enough for its parts to be drawn.
    // Its place is lit in full by such a world, and the ambient light of vehicles adds half as much again to the client's.
    expect(readPixel(plain.picture ?? { pixels: new Uint8Array(0) }, 128, 128)).toEqual([100, 50, 0, 255]);
    expect(readPixel(lit.picture ?? { pixels: new Uint8Array(0) }, 128, 128)).toEqual([150, 75, 0, 255]);
  });

  it("should give the same picture each time for the same preview", () => {
    const subject = { kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) } as const;
    const command = buildCommand("gCrate", { rotation: { x: 20, y: 30, z: 40 }, zoom: 100 });

    expect(renderPreview(command, subject, buildSource(CLUMP)).picture?.pixels).toEqual(renderPreview(command, subject, buildSource(CLUMP)).picture?.pixels);
  });
});

describe("collectPreviews", () => {
  it("should hold each picture under the id of its TextDraw, and leave out a preview with no picture", () => {
    const subject = { kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) } as const;
    const first = renderPreview(buildCommand("gFirst"), subject, buildSource(CLUMP));
    const second = renderPreview(buildCommand("gSecond"), subject, null);
    const none = renderPreview(buildCommand("gNone"), { kind: EPreviewKind.NONE, model: 0, definition: null }, null);
    const previews = collectPreviews([first, second, none]);

    expect([...previews.keys()]).toEqual(["gFirst", "gSecond"]);
    expect(previews.get("gFirst")).toBe(first.picture);
  });

  it("should hold nothing for no preview", () => {
    expect(collectPreviews([]).size).toBe(0);
  });
});
