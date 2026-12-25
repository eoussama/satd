import { describe, expect, it } from "vitest";

import { readIndentUnit } from "./indent.helper.ts";



describe("what a text indents by", () => {
  it("should be what the first line of a block starts with", () => {
    expect(readIndentUnit("a {\n    shadow: 1;\n}\n")).toBe("    ");
    expect(readIndentUnit("@group a {\n\tb {\n\t\tshadow: 1;\n\t}\n}\n")).toBe("\t");
  });

  it("should not be taken from a comment, however its lines start", () => {
    expect(readIndentUnit("/* The dial.\n   The needle turns. */\n  // A note\n@group a {\n  b { }\n}\n")).toBe("  ");
    expect(readIndentUnit("a { text: \"/*\"; }\nb {\n    shadow: 1;\n}\n")).toBe("    ");
  });

  it("should be two spaces when nothing is indented", () => {
    expect(readIndentUnit("a { shadow: 1; }\n/* never closed\n   b")).toBe("  ");
  });
});
