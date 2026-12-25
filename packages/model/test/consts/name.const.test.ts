import { describe, expect, it } from "vitest";

import { RESERVED_NAMES } from "../../src/consts/name.const.ts";



describe("the names Pawn has a use for", () => {
  it("should hold each name once, in order", () => {
    expect(new Set(RESERVED_NAMES).size).toBe(RESERVED_NAMES.length);
    expect([...RESERVED_NAMES].sort()).toEqual(RESERVED_NAMES);
  });

  it("should hold the 35 words of the language and the 21 constants the compiler declares itself", () => {
    const constants = ["EOS", "__Pawn", "__PawnBuild", "__compat", "__date", "__file", "__line", "__optimisation", "__optimization", "__time", "__timestamp", "cellbits", "cellmax", "cellmin", "charbits", "charmax", "charmin", "debug", "false", "true", "ucharmax"];
    const words = RESERVED_NAMES.filter(name => !constants.includes(name));

    expect(RESERVED_NAMES).toHaveLength(56);
    expect(RESERVED_NAMES).toEqual(expect.arrayContaining(constants));
    expect(words).toHaveLength(35);
    expect(words).toEqual(expect.arrayContaining(["__addressof", "__emit", "assert", "char", "const", "defined", "enum", "forward", "native", "new", "operator", "public", "sizeof", "sleep", "state", "static", "stock", "tagof", "while"]));
  });

  it("should hold the words and the constants the community compiler added in 3.10.11, which a script for open.mp is compiled with", () => {
    expect(RESERVED_NAMES).toEqual(expect.arrayContaining(["__nameof", "__pragma", "__static_assert", "__static_check"]));
    expect(RESERVED_NAMES).toEqual(expect.arrayContaining(["__optimisation", "__optimization", "__timestamp"]));
  });

  it("should hold no word the compiler only names in its messages", () => {
    expect(RESERVED_NAMES).not.toContain("begin");
    expect(RESERVED_NAMES).not.toContain("end");
    expect(RESERVED_NAMES).not.toContain("then");
  });

  it("should hold every name in the case the compiler knows it by", () => {
    expect(RESERVED_NAMES).toContain("EOS");
    expect(RESERVED_NAMES).not.toContain("eos");
    expect(RESERVED_NAMES).not.toContain("New");
  });
});
