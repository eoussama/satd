import { describe, expect, it } from "vitest";

import { ARGUMENT_NAMES } from "../../src/consts/argument.const.ts";
import { EPawnArgument } from "../../src/enums/argument.enum.ts";



describe("what the values a script passes are called", () => {
  it("should be words of their own for each, as they stand in the middle of a sentence", () => {
    const names = Object.values(EPawnArgument).map(argument => ARGUMENT_NAMES[argument]);

    expect(new Set(names).size).toBe(names.length);
    expect(names.filter(name => !/^[a-z]+(?: [a-z\d]+)*$/.test(name))).toEqual([]);
  });
});
