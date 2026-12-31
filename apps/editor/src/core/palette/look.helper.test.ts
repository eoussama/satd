import { describe, expect, it } from "vitest";

import { useSheetStore } from "../../state/sheet.state.ts";
import { describeLook, nameColor } from "./look.helper.ts";



describe("what a color is called that has no name yet", () => {
  it("should be one plain word for how it looks, whatever its alpha is", () => {
    const colors: Readonly<Record<string, ReadonlyArray<number>>> = {
      black: [0x000000FF, 0x10141FE0, 0x0A0E17C8],
      gray: [0x808080FF, 0x9AA4B8FF],
      white: [0xFFFFFFFF, 0xE1E1E1FF, 0xF4F6FB00],
      red: [0xFF0000FF, 0xC8553DFF, 0xE5484DFF, 0xB4191DFF, 0xFF0010FF],
      pink: [0xFFC0CBFF, 0xFF69B4FF],
      orange: [0xFFA500FF, 0xF28C4EFF],
      brown: [0x8B4513FF, 0x5A4520FF],
      yellow: [0xF2C14EFF, 0xFFFF00FF, 0xD9B44AFF],
      green: [0x5FD3A1FF, 0x36682CFF, 0x00FF00FF],
      cyan: [0x00FFFFFF],
      blue: [0x2A3247FF, 0x1B2B5EFF, 0x6FB7E9FF],
      purple: [0xA86EFCFF, 0x800080FE],
    };

    expect(Object.fromEntries(Object.entries(colors).map(([word, list]) => [word, list.map(describeLook)]))).toEqual(Object.fromEntries(Object.entries(colors).map(([word, list]) => [word, list.map(() => word)])));
  });

  it("should be the name the text of the document has for that very color, and none that only stands in a comment or in what a TextDraw says", () => {
    useSheetStore.getState().open([
      "// $old: #10141F;",
      "/* $older: #10141F; */",
      "$gold: #F2C14E; $sun: #F2C14E;",
      "$row: 14;",
      "$sky : rgb(1, 2, 3)",
      "$sea: aqua",
      "title { text: \"$night: #0A0E17;\"; color: $gold; }",
    ].join("\n"));

    expect([0xF2C14EFF, 0xF2C14E80, 0x10141FFF, 0x00FFFFFF, 0x0A0E17FF].map(color => nameColor(color))).toEqual(["gold", "yellow", "black", "sea", "black"]);
  });

  it("should be how it looks where the document is no text", () => {
    useSheetStore.getState().open(null);

    expect(nameColor(0xF2C14EFF)).toBe("yellow");
  });
});
