import { describe, expect, it } from "vitest";

import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";
import { parseJson } from "./json.helper.ts";



describe("jSON that was carried from somewhere", () => {
  it("should be read as it is where it is JSON, with whatever its texts hold", () => {
    expect(parseJson("{\"text\":\"a\u00A0\u201Cb\u201D\"}")).toEqual([null, { text: "a\u00A0\u201Cb\u201D" }]);
    expect(parseJson("null")).toEqual([null, null]);
  });

  it("should be read as what was meant where a page or a chat changed it", () => {
    expect(parseJson("\uFEFF{\n\u00A0\u00A0\u201Ctext\u201D:\u00A0\u201CHi\u201D\u200B\n}")).toEqual([null, { text: "Hi" }]);
    expect(parseJson("{\u00A0\"text\": \"a\u00A0b\" }")).toEqual([null, { text: "a b" }]);
  });

  it("should not be looked through for that where it is longer than any text the editor takes", () => {
    const write = (length: number): string => `{\u201Ctext\u201D: "Hi"${" ".repeat(length)}}`;

    expect(parseJson(write(9))).toEqual([null, { text: "Hi" }]);
    expect(parseJson(write(SHEET_MAX_LENGTH))[0]).toBeInstanceOf(Error);
  });

  it("should be refused where it is none either way", () => {
    expect(parseJson("Hello\u00A0there")[0]).toBeInstanceOf(Error);
    expect(parseJson("{ position:\u00A010 }")[0]).toBeInstanceOf(Error);
    expect(parseJson("")[0]).toBeInstanceOf(Error);
  });
});
