import { deflateSync } from "fflate";
import { describe, expect, it } from "vitest";
import { LINK_TEXT_MAX_LENGTH } from "../../src/consts/index.ts";
import { ELinkProblem } from "../../src/enums/index.ts";
import { joinBytes, packText, unpackText } from "../../src/helpers/pack.helper.ts";



describe("packText", () => {
  it.each([["nothing", ""], ["a word", "hello"], ["letters of every kind", "é ž 你好 🎉 \r\n\t"], ["a long text", "position: 1 2;\n".repeat(20_000)]])("should pack %s and have it back", (_, text) => {
    expect(unpackText(packText(text))).toBe(text);
  });

  it("should make less of a screen than there is of it, and of a small one as well", () => {
    const text = "buy {\n  text: \"Buy\";\n  position: 320 120;\n  alignment: center;\n  color: #FFFFFFFF;\n}\n";

    expect(packText(text).length).toBeLessThan(text.length / 2);
  });
});

describe("unpackText", () => {
  const text = "buy {\n  text: \"Buy\";\n  position: 320 120;\n}\n".repeat(40);
  const packed = packText(text);

  it("should refuse what was cut off, wherever it was", () => {
    for (let length = 0; length < packed.length; length++) {
      expect(() => unpackText(packed.slice(0, length)), String(length)).toThrow(expect.objectContaining({ problem: ELinkProblem.DAMAGED }));
    }
  });

  it("should refuse what has any other byte in it", () => {
    // The last byte has bits behind the end, which say nothing.
    for (let at = 0; at < packed.length - 1; at++) {
      const other = packed.slice();

      other[at]! ^= 0x10;

      expect(() => unpackText(other), String(at)).toThrow(expect.objectContaining({ name: "LinkError" }));
    }
  });

  it("should stop at more than a screen can be, before all of it is there", () => {
    const bomb = joinBytes([new Uint8Array(3), deflateSync(new Uint8Array(LINK_TEXT_MAX_LENGTH * 20))]);
    const start = performance.now();

    expect(bomb.length).toBeLessThan(50_000);
    expect(() => unpackText(bomb)).toThrow(expect.objectContaining({ problem: ELinkProblem.TOO_LARGE }));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
