import type { IPawnHome } from "@satd/pawn";

import { createTextDraw } from "@satd/model";
import { EPawnArgument, EPawnProperty } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { GILDED } from "../../test/palettes.ts";
import { findKeptArguments, isPainted, toCopiedRead } from "./options.helper.ts";



const LOGO = createTextDraw({ id: "logo", name: "gLogo", position: { x: 0, y: 24 }, text: "Score: %d" });

const READ = {
  setters: [EPawnProperty.FONT, EPawnProperty.SHADOW],
  arguments: {
    [EPawnArgument.X]: { source: "HUD_X + offset", value: 0 },
    [EPawnArgument.TEXT]: { source: "\"Score: %d\", score", value: "Score: %d" },
  },
};

const HOME: IPawnHome = { handle: "td[0]", player: null, setter: null, players: [], declaration: "new Text:td[4]", turn: 0, isCopy: false, array: { place: 0, size: 4, taken: [] } };

describe("what is still written as it was read", () => {
  it("should write the value of the TextDraw once the user has set another than the import gave it", () => {
    expect(findKeptArguments({ ...LOGO, position: { x: 12, y: 24 } }, READ)).toEqual({ text: "\"Score: %d\", score" });
    expect(findKeptArguments(LOGO, { setters: [], arguments: {} })).toEqual({});
  });

  it("should not write back what a color was computed as that follows one of a palette by now, though it is the same number", () => {
    const read = { setters: [], arguments: { [EPawnArgument.COLOR]: { source: "gColor", value: 0xF2C14EFF }, [EPawnArgument.BOX_COLOR]: { source: "gBox", value: LOGO.boxColor } } };

    expect(findKeptArguments({ ...LOGO, color: 0xF2C14EFF }, read)).toEqual({ [EPawnArgument.COLOR]: "gColor", [EPawnArgument.BOX_COLOR]: "gBox" });
    expect(findKeptArguments({ ...LOGO, ...GILDED }, read)).toEqual({ [EPawnArgument.BOX_COLOR]: "gBox" });
  });

  it("should be told to have colors of palettes by what a TextDraw follows", () => {
    expect([LOGO, { ...LOGO, ...GILDED }].map(isPainted)).toEqual([false, true]);
  });
});

describe("what is remembered of the code for a copy", () => {
  it("should be what the original had of everything the copy has as it was read", () => {
    expect(toCopiedRead({ ...LOGO, id: "logo2" }, READ)).toEqual(READ);
  });

  it("should tell what the script keeps the original in as that of a copy, which goes beside it", () => {
    expect(toCopiedRead({ ...LOGO, id: "logo2" }, { ...READ, home: HOME })).toEqual({ ...READ, home: { ...HOME, isCopy: true } });
  });

  it("should have the colors of a palette its arguments go by", () => {
    const colors = { COLOR_GOLD: { palette: "shop", color: "gold" } };

    expect(toCopiedRead({ ...LOGO, id: "logo2" }, { ...READ, colors })).toEqual({ ...READ, colors });
  });

  it("should not have what the copy was moved away from, though it is moved back to that value later", () => {
    const read = toCopiedRead({ ...LOGO, id: "logo2", position: { x: 8, y: 32 } }, READ);

    expect(read).toEqual({ setters: READ.setters, arguments: { [EPawnArgument.TEXT]: READ.arguments[EPawnArgument.TEXT] } });
    expect(findKeptArguments({ ...LOGO, id: "logo2" }, read)).toEqual({ [EPawnArgument.TEXT]: "\"Score: %d\", score" });
  });
});
