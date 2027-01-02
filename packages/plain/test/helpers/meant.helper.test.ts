import { describe, expect, it } from "vitest";
import { toMeantScript, toMeantSheet } from "../../src/index.ts";



describe("what is meant by a text that comes from elsewhere", () => {
  it("should be a document without what a chat says around it, its curly quotes and the ends of its lines", () => {
    expect(toMeantSheet("Here it is:\r\n```text\r\na {\r\n  text: \u201CHi\u201D;\r\n}\r\n```\r\nHave fun!")).toBe("a {\n  text: \"Hi\";\n}\n");
  });

  it("should be code in the same way, where a long dash counts down", () => {
    expect(toMeantScript("```pawn\rnew a = b\u2014;\rprint(\u201CHi\u201D);\r```")).toBe("new a = b--;\nprint(\"Hi\");\n");
  });
});
