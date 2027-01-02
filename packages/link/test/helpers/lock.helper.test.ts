import { describe, expect, it } from "vitest";
import { ELinkProblem } from "../../src/enums/index.ts";
import { lockBytes, unlockBytes } from "../../src/helpers/lock.helper.ts";



const bytes = Uint8Array.of(1, 2, 3, 4, 5);

describe("lockBytes", () => {
  it("should lock bytes that open with the password, each time to something else", async () => {
    const [first, second] = [await lockBytes(bytes, "open sesame"), await lockBytes(bytes, "open sesame")];

    expect(first).not.toEqual(second);
    expect(await unlockBytes(first, "open sesame")).toEqual(bytes);
    expect(await unlockBytes(second, "open sesame")).toEqual(bytes);
  });

  it("should take a password however its accents are typed", async () => {
    expect(await unlockBytes(await lockBytes(bytes, "caf\u00E9"), "cafe\u0301")).toEqual(bytes);
  });
});

describe("unlockBytes", () => {
  it("should refuse every other password, and what was changed", async () => {
    const locked = await lockBytes(bytes, "open sesame");
    const other = locked.slice();

    other[other.length - 1]! ^= 1;

    for (const [what, password] of [[locked, "Open sesame"], [locked, ""], [locked, "open sesame "], [other, "open sesame"], [locked.slice(0, 20), "open sesame"]] as const) {
      await expect(unlockBytes(what, password)).rejects.toMatchObject({ problem: ELinkProblem.WRONG_PASSWORD });
    }
  });
});
