import { describe, expect, it } from "vitest";

import { FALLBACK_NAME, MAX_NAME_LENGTH, RESERVED_WORDS } from "../../src/consts/name.const.ts";
import { isPawnName } from "../../src/helpers/name.helper.ts";



describe("the limits on a name", () => {
  it("should keep 31 characters of a name, as the compiler does", () => {
    expect(MAX_NAME_LENGTH).toBe(31);
  });

  it("should hold the compiler's keywords, each once and in order", () => {
    expect(RESERVED_WORDS).toHaveLength(31);
    expect(new Set(RESERVED_WORDS).size).toBe(RESERVED_WORDS.length);
    expect([...RESERVED_WORDS].sort()).toEqual(RESERVED_WORDS);
    expect(RESERVED_WORDS).toEqual(expect.arrayContaining(["new", "static", "stock", "public", "forward", "native", "const", "enum"]));
  });

  it("should fall back on a name that is itself a valid symbol", () => {
    expect(isPawnName(FALLBACK_NAME)).toBe(true);
  });
});
