import { MAX_NAME_LENGTH as MAX_VARIABLE_NAME_LENGTH, RESERVED_NAMES } from "@satd/model";
import { describe, expect, it } from "vitest";

import { FALLBACK_NAME, MAX_NAME_LENGTH, RESERVED_WORDS } from "../../src/consts/name.const.ts";
import { isPawnName } from "../../src/helpers/name.helper.ts";



describe("the limits on a name", () => {
  it("should keep 31 characters of a name, as the compiler does", () => {
    expect(MAX_NAME_LENGTH).toBe(31);
  });

  it("should keep the model's limit on the name of a TextDraw, so that the two never part", () => {
    expect(MAX_NAME_LENGTH).toBe(MAX_VARIABLE_NAME_LENGTH);
  });

  it("should hold the compiler's keywords and the constants it declares itself, each once and in order", () => {
    expect(RESERVED_WORDS).toHaveLength(56);
    expect(new Set(RESERVED_WORDS).size).toBe(RESERVED_WORDS.length);
    expect([...RESERVED_WORDS].sort()).toEqual(RESERVED_WORDS);
    expect(RESERVED_WORDS).toEqual(expect.arrayContaining(["new", "static", "stock", "public", "forward", "native", "const", "enum"]));
    expect(RESERVED_WORDS).toEqual(expect.arrayContaining(["true", "false", "EOS", "cellmax", "cellmin", "debug"]));
  });

  it("should hold the names the model refuses a TextDraw, and no other", () => {
    expect(RESERVED_WORDS).toEqual(RESERVED_NAMES);
  });

  it("should fall back on a name that is itself a valid symbol", () => {
    expect(isPawnName(FALLBACK_NAME)).toBe(true);
  });
});
