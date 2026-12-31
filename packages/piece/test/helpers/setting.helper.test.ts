import { EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { countParts, layPiece, readPartSettings, withPieceValue } from "../../src/index.ts";
import { toShape } from "../fixtures/piece.fixture.ts";



describe("what the parts of something ready-made take of what it is set to", () => {
  it("should be told for each part, and go along with what is lit of a ring", () => {
    const read = (...shape: Parameters<typeof toShape>): object => Object.fromEntries(readPartSettings(toShape(...shape)));

    expect(read(EPieceKind.BUTTON, { values: { corner: 0 } })).toEqual({ button_fill: { color: "color" }, button_label: { color: "text-color", text: "text" } });
    expect(read(EPieceKind.WINDOW, { values: { corner: 0 } })).toEqual({ window_bar: { color: "bar-color" }, window_body: { color: "color" }, window_title: { color: "text-color", text: "text" } });
    expect(read(EPieceKind.RADIAL, { values: { "dots": 8, "full": 20, "text-kind": "none" } })).toMatchObject({ radial_middle: { color: "middle" }, radial_step_2: { color: "color" }, radial_step_3: { color: "background" } });
  });

  it("should be nothing for a strip that lies between two colors", () => {
    expect(readPartSettings(toShape(EPieceKind.GRADIENT)).size).toBe(0);
  });
});

describe("what something ready-made is set to", () => {
  it("should be another value and all else as it was", () => {
    const { values } = toShape(EPieceKind.BUTTON);

    expect(withPieceValue({ values }, "corner", 3)).toEqual({ ...values, corner: 3 });
    expect(withPieceValue({ values }, "text", "Buy")).toEqual({ ...values, text: "Buy" });
  });

  it("should be its own text once a ring that said how full it is is given one", () => {
    expect(withPieceValue(toShape(EPieceKind.RADIAL), "text", "Fuel")).toMatchObject({ "text": "Fuel", "text-kind": "own" });
  });

  it("should start its own text with what it said, and have back the one it was given before", () => {
    expect(withPieceValue(toShape(EPieceKind.RADIAL, { values: { full: 35 } }), "text-kind", "own")).toMatchObject({ "text": "35%", "text-kind": "own" });
    expect(withPieceValue(toShape(EPieceKind.RADIAL, { values: { full: 35, text: "Fuel" } }), "text-kind", "own")).toMatchObject({ text: "Fuel" });
    expect(withPieceValue(toShape(EPieceKind.RADIAL, { values: { "full": 35, "text": "50%", "text-kind": "own" } }), "text-kind", "own")).toMatchObject({ text: "50%" });
    expect(withPieceValue(toShape(EPieceKind.RADIAL, { values: { full: 35, text: "Fuel" } }), "text-kind", "none")).toMatchObject({ "text": "Fuel", "text-kind": "none" });
  });
});

describe("the order parts are named in", () => {
  it("should be the one their numbers say, with those that have none first and as they were", () => {
    const parts = layPiece(toShape(EPieceKind.RADIAL, { values: { dots: 12 } })).map(({ id }) => id);

    expect(countParts(parts, id => id)).toEqual(["radial_middle", "radial_label", ...Array.from({ length: 12 }, (_, index) => `radial_step_${index + 1}`)]);
    expect(countParts(["window_title", "window_bar"], id => id)).toEqual(["window_title", "window_bar"]);
  });
});
