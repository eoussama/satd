import { describe, expect, it } from "vitest";

import { toUnfenced } from "./fence.helper.ts";



describe("the code in the answer of a chat", () => {
  it("should be what stands between the lines that mark it, without what the chat says around it", () => {
    expect(toUnfenced("Here is your shop:\n\n```text\nbuy {\n  text: \"Buy\";\n}\n```\n\nTell me the prices.")).toBe("buy {\n  text: \"Buy\";\n}\n");
    expect(toUnfenced("Sure.\r\n  ````pawn\r\na = 1;\r\n  ````\r\n")).toBe("a = 1;\n");
  });

  it("should be all of it in one piece where there are several blocks, and go to the end where the last is not closed", () => {
    expect(toUnfenced("```\na { }\n```\nand\n```\nb { }\n```")).toBe("a { }\n\nb { }\n");
    expect(toUnfenced("```\na { }\nb { }")).toBe("a { }\nb { }\n");
  });

  it("should be everything as it is where no code is marked, or nothing is in it", () => {
    const source = "a {\r\n  text: \"``` hi\";\r\n}";

    expect(toUnfenced(source)).toBe(source);
    expect(toUnfenced("")).toBe("");
    expect(toUnfenced("```\n```\nhello")).toBe("```\n```\nhello");
  });
});
