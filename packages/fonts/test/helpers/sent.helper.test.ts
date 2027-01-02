import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { countSentBytes, findSentEnd, toSentText, toSentTextDraw } from "../../src/index.ts";



describe("what is written of a text", () => {
  it("should be without the spaces at its end, which would cost it its last line", () => {
    expect(toSentText("Hello ")).toBe("Hello");
    expect(toSentText("Hello   ")).toBe("Hello");
    expect(toSentText("Hello ~n~World ")).toBe("Hello ~n~World");
    expect(toSentText("~r~Hello~w~  ")).toBe("~r~Hello~w~");
    expect(toSentText("é ")).toBe("é");
  });

  it("should be a blank when there is nothing else in it, and never empty", () => {
    expect(toSentText("")).toBe("_");
    expect(toSentText(" ")).toBe("_");
    expect(toSentText("     ")).toBe("_");
  });

  it("should count what the game has no byte for as not there, and leave it for whoever tells of it", () => {
    expect(toSentText("Hello \u200B")).toBe("Hello\u200B");
    expect(toSentText("Hello \u2192 ")).toBe("Hello\u2192");
    expect(toSentText("Hello \u{1F600} \u2192")).toBe("Hello\u{1F600}\u2192");
    expect(toSentText("\u2192")).toBe("_\u2192");
    expect(toSentText(" \u00A0 ")).toBe("_\u00A0");
  });

  it("should end after the last character that is sent", () => {
    expect(["Hello", "Hello  ", "Hello \u2192 ", "A\u{1F600}", "  ", ""].map(findSentEnd)).toEqual([5, 5, 5, 1, 0, 0]);
  });

  it("should be what was typed wherever the game loses no line", () => {
    for (const text of ["Hello", " Hello", "Hello ~n~World", "Hello~n~", "Hello ~n~", "~n~~n~", "Hello ~w~", "~r~", " ~w~", "_", "_ _", "Hello\t", "a\u{E0B0}", "é", "\u2192a"]) {
      expect(toSentText(text), text).toBe(text);
    }
  });

  it("should leave what follows a ~n~ at the end out, as the line it would begin is not drawn either way", () => {
    expect(toSentText("Hello~n~ ")).toBe("Hello~n~");
  });
});

describe("what is written of a TextDraw", () => {
  it("should be the TextDraw itself when its text is written as it was typed", () => {
    const textdraw = createTextDraw({ id: "a", name: "a", text: "Hello" });

    expect(toSentTextDraw(textdraw)).toBe(textdraw);
  });

  it("should be the same one each time when it is not, with nothing changed but the text", () => {
    const textdraw = createTextDraw({ id: "a", name: "a", text: "Hello ", outline: 1 });
    const sent = toSentTextDraw(textdraw);

    expect(sent).toEqual({ ...textdraw, text: "Hello" });
    expect(toSentTextDraw(textdraw)).toBe(sent);
    expect(textdraw.text).toBe("Hello ");
  });

  it("should be so for a sprite too, whose texture is not found under a name with a space at its end", () => {
    expect(toSentTextDraw(createTextDraw({ id: "a", name: "a", font: 4, text: "LD_SPAC:white " })).text).toBe("LD_SPAC:white");
  });
});

describe("the bytes the game receives of a text", () => {
  it("should be counted without what is left out", () => {
    expect(countSentBytes("Hello")).toBe(5);
    expect(countSentBytes("Hello  ")).toBe(5);
    expect(countSentBytes("H\u2192i")).toBe(2);
    expect(countSentBytes("")).toBe(0);
    expect(countSentBytes("   ")).toBe(0);
  });
});
