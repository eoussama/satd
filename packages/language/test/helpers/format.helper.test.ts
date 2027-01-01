import { describe, expect, it } from "vitest";

import { format } from "../../src/helpers/format.helper.ts";



describe("format", () => {
  it("should leave a text without a gap as it is", () => {
    expect(format("Save the file", {}, "en")).toBe("Save the file");
  });

  it("should put each value into its gap, wherever a language has it", () => {
    expect(format("{name} of {count}", { name: "Box", count: 3 }, "en")).toBe("Box of 3");
    expect(format("{count}: {name}, {name}", { name: "Box", count: 3 }, "en")).toBe("3: Box, Box");
  });

  it("should write a value in small letters where the gap asks for it, by the rules of the language", () => {
    expect(format("Undid {step:lower}", { step: "Move INFO" }, "en")).toBe("Undid move info");
    expect(format("{step:lower}", { step: "INFO" }, "tr")).toBe("ınfo");
  });

  it("should take a brace behind a backslash for a letter, and a backslash behind one", () => {
    expect(format("\\{RRGGBB\\} and \\\\", {}, "en")).toBe("{RRGGBB} and \\");
    expect(format("{count, plural, one {a \\} #} other {# \\{}}", { count: 1 }, "en")).toBe("a } 1");
  });

  it("should not read what is put into a gap", () => {
    expect(format("Renamed to {name}", { name: "{count} \\ #" }, "en")).toBe("Renamed to {count} \\ #");
  });

  it("should pick the form a language has for a number", () => {
    const english = "{count, plural, one {# color} other {# colors}}";
    const polish = "{count, plural, one {# kolor} few {# kolory} many {# kolorów} other {# koloru}}";
    const arabic = "{count, plural, zero {0} one {1} two {2} few {3-10} many {11-99} other {100}}";

    expect([0, 1, 2].map(count => format(english, { count }, "en"))).toEqual(["0 colors", "1 color", "2 colors"]);
    expect([1, 2, 5, 22, 112].map(count => format(polish, { count }, "pl"))).toEqual(["1 kolor", "2 kolory", "5 kolorów", "22 kolory", "112 kolorów"]);
    expect([0, 1, 2, 7, 40, 100].map(count => format(arabic, { count }, "ar"))).toEqual(["0", "1", "2", "3-10", "11-99", "100"]);
  });

  it("should take the form for one number alone before that of its kind", () => {
    const text = "{count, plural, =0 {none} =1 {once} one {# time} other {# times}}";

    expect([0, 1, 2].map(count => format(text, { count }, "en"))).toEqual(["none", "once", "2 times"]);
  });

  it("should pick by a number that was written for people already, and write it as it is", () => {
    expect(format("{count, plural, one {# file} few {# files} other {# of files}}", { count: "1,003" }, "ro")).toBe("1,003 files");
    expect(format("{count, plural, one {# file} other {# files}}", { count: "1" }, "en")).toBe("1 file");
  });

  it("should fill the gaps in the form that was picked", () => {
    expect(format("{count, plural, one {{name} is} other {{name} are}} here", { count: 2, name: "A and B" }, "en")).toBe("A and B are here");
  });

  it("should say what goes with a value, or else what is said of every other", () => {
    const text = "{kind, select, box {a box} other {a thing}}";

    expect(format(text, { kind: "box" }, "en")).toBe("a box");
    expect(format(text, { kind: "text" }, "en")).toBe("a thing");
  });

  it("should fail where nothing was given for a gap, or the gap is not closed", () => {
    expect(() => format("{name}", {}, "en")).toThrow("Nothing was given for {name}");
    expect(() => format("{name", { name: "Box" }, "en")).toThrow("A brace is not closed");
  });
});
