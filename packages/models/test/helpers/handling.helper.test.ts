import type { IHandlingFile } from "../../src/types/handling.type.ts";

import { describe, expect, it } from "vitest";

import { findHandling, parseHandlingFile } from "../../src/helpers/handling.helper.ts";
import { toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Write the line of a vehicle: 36 values, of which a preview reads five and a test needs to tell the others apart
 *
 * @param name - The name the line starts with
 * @param values - The values that matter, by their places counted from the name as 0
 * @returns The values of the line, in order
 */
function toValues(name: string, values: Readonly<Record<number, string>> = {}): Array<string> {
  const known: Readonly<Record<number, string>> = { 0: name, 21: "1.2", 24: "0.25", 25: "-0.10", 31: "40002004", 32: "C04000", ...values };

  return Array.from({ length: 36 }, (_, place) => known[place] ?? `${place}.5`);
}

/**
 * @description
 * Read a handling file from its text
 *
 * @param text - The text of the file
 * @returns What the file holds
 */
function read(text: string): IHandlingFile {
  return parseHandlingFile(Uint8Array.from(toText(text)));
}

describe("parseHandlingFile", () => {
  it("should take the five values a preview needs from their places in the line of a vehicle", () => {
    expect(read(`${toValues("CART").join(" ")}\r\n`)).toEqual({
      lines: [{ name: "CART", suspensionForce: Math.fround(1.2), suspensionUpperLimit: 0.25, suspensionLowerLimit: Math.fround(-0.1), modelFlags: 0x40002004, handlingFlags: 0xC04000 }],
      problems: [],
    });
  });

  it("should part the values at spaces, tabs and commas alike, however many stand between two", () => {
    const line = toValues("CART");

    expect(read(line.join("\t"))).toEqual(read(line.join(" ")));
    expect(read(line.join(" \t  "))).toEqual(read(line.join(" ")));
    expect(read(line.join(", "))).toEqual(read(line.join(" ")));
    expect(read(`  \t${line.join(" ")}  `)).toEqual(read(line.join(" ")));
  });

  it("should pass over comments, the lines of the four other tables and empty lines", () => {
    const others = [";", "!", "$", "%", "^"].map(mark => `${mark} ${toValues("CART").join(" ")}`);

    expect(read([...others, "", "   ", "\t", ";the end"].join("\r\n"))).toEqual({ lines: [], problems: [] });
  });

  it("should go on after a line that says it is the end, since a line break leaves the game more than those words", () => {
    expect(read(`;the end\r\n${toValues("CART").join(" ")}`).lines.map(line => line.name)).toEqual(["CART"]);
  });

  it("should read a number as far as it goes, and 0 where the game finds none", () => {
    const { lines, problems } = read(toValues("CART", { 21: "2.5x", 24: "none", 25: "-.5e1", 31: "1g", 32: "zz" }).join(" "));

    expect(lines).toEqual([{ name: "CART", suspensionForce: 2.5, suspensionUpperLimit: 0, suspensionLowerLimit: -5, modelFlags: 1, handlingFlags: null }]);
    expect(problems).toEqual([]);
  });

  it("should give the values a line has when it stops early, and say on which line that is", () => {
    const { lines, problems } = read(`; a comment\n${toValues("CART").slice(0, 25).join(" ")}\n${toValues("VAN").join(" ")}\n`);

    expect(lines[0]).toEqual({ name: "CART", suspensionForce: Math.fround(1.2), suspensionUpperLimit: 0.25, suspensionLowerLimit: null, modelFlags: null, handlingFlags: null });
    expect(lines[1]?.name).toBe("VAN");
    expect(problems).toEqual([{ line: 2, message: "A line of a vehicle holds 33 values at the least up to its handling flags, and this one holds 25" }]);
  });

  it("should give no line for a file that holds none", () => {
    expect(parseHandlingFile(new Uint8Array(0))).toEqual({ lines: [], problems: [] });
  });
});

describe("findHandling", () => {
  it("should give a vehicle the values of its line", () => {
    const file = read(`${toValues("VAN", { 21: "3" }).join(" ")}\n${toValues("CART").join(" ")}`);

    expect(findHandling(file, "CART")).toEqual({ suspensionForce: Math.fround(1.2), suspensionUpperLimit: 0.25, suspensionLowerLimit: Math.fround(-0.1), modelFlags: 0x40002004, handlingFlags: 0xC04000 });
    expect(findHandling(file, "VAN")?.suspensionForce).toBe(3);
  });

  it("should give nothing for a vehicle the file has no line for, and for no name at all", () => {
    const file = read(toValues("CART").join(" "));

    expect(findHandling(file, "TRUCK")).toBeNull();
    expect(findHandling(file, "")).toBeNull();
    expect(findHandling(file, "CARTS")).toBeNull();
  });

  it("should find a line with regard to case, as the game does", () => {
    expect(findHandling(read(toValues("Cart").join(" ")), "CART")).toBeNull();
  });

  it("should take a line whose first word goes on after the name for one of the vehicle", () => {
    expect(findHandling(read(toValues("CART_OLD").join(" ")), "CART")?.suspensionForce).toBe(Math.fround(1.2));
  });

  it("should go by the last of two lines, and by the one before it for what the last stops before", () => {
    const short = toValues("CART", { 21: "7", 24: "0.5" }).slice(0, 25);

    expect(findHandling(read(`${toValues("CART").join(" ")}\n${short.join(" ")}`), "CART")).toEqual({
      suspensionForce: 7,
      suspensionUpperLimit: 0.5,
      suspensionLowerLimit: Math.fround(-0.1),
      modelFlags: 0x40002004,
      handlingFlags: 0xC04000,
    });
  });

  it("should give 0 for what no line gives, which is what the game starts from", () => {
    expect(findHandling(read("CART 1 2 3"), "CART")).toEqual({ suspensionForce: 0, suspensionUpperLimit: 0, suspensionLowerLimit: 0, modelFlags: 0, handlingFlags: 0 });
  });
});
