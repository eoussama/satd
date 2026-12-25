import { ECommandKind } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createPreviewCommand } from "../../test/preview.ts";
import { toModelNumber, toPreviewCommand, toPreviewKey } from "./command.helper.ts";



describe("the command of a model preview", () => {
  it("should read a model number in 16 bits with a sign, as the client does", () => {
    expect([411, -2000, 65536 + 7, 40000].map(toModelNumber)).toEqual([411, -2000, 7, 40000 - 65536]);
  });

  it("should say of a TextDraw what its picture is made of", () => {
    const textdraw = createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, backgroundColor: 0x112233FF, color: 0xFFFFFF80, preview: { model: 411, rotation: { x: -10, y: 0, z: 45 }, zoom: 0.5, vehicleColors: [3, 1] } });

    expect(toPreviewCommand(textdraw)).toMatchObject({
      kind: ECommandKind.PREVIEW,
      textdrawId: "car",
      preview: { model: 411, rotation: { x: -10, y: 0, z: 45 }, zoom: 0.5, vehicleColors: [3, 1] },
      backgroundColor: 0x112233FF,
      color: 0xFFFFFF80,
    });
  });

  it("should have one key for what makes one picture, whatever TextDraw it is of and whatever tints it", () => {
    const first = createPreviewCommand(411);

    expect(toPreviewKey({ ...first, textdrawId: "other", color: 0x000000FF })).toBe(toPreviewKey(first));
  });

  it("should have another key for another model, rotation, zoom, color and background", () => {
    const keys = [
      createPreviewCommand(411),
      createPreviewCommand(400),
      createPreviewCommand(411, { rotation: { x: 1, y: 0, z: 0 } }),
      createPreviewCommand(411, { rotation: { x: 0, y: 1, z: 0 } }),
      createPreviewCommand(411, { rotation: { x: 0, y: 0, z: 1 } }),
      createPreviewCommand(411, { zoom: 2 }),
      createPreviewCommand(411, { vehicleColors: [1, -1] }),
      createPreviewCommand(411, { vehicleColors: [-1, 1] }),
      createPreviewCommand(411, {}, "a", 0),
    ].map(toPreviewKey);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
