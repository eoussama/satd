import { describe, expect, it } from "vitest";

import { ESheetProperty } from "../../src/enums/property.enum.ts";
import { findSheetValue } from "../../src/helpers/outline.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



/**
 * @description
 * A sheet with a group in a group, whose rules take values from their own block, from both groups and from nobody
 */
const SOURCE = `@group outer {
  origin: 200 140;
  shadow: 1;
  color: red;
  letter-size: 0.3 1.2;

  @group inner {
    color: blue;
    letter-size: 0.5 bad;

    a {
      color: green;
      color: #12;
      position: 8 4;
    }

    b { }
  }

  c { shadow: 0; }
}

d { }
`;

/**
 * @description
 * The outline of the sheet
 */
const { outline } = parseSheet(SOURCE);

/**
 * @description
 * Find the value that decides a number of a property, and write it as it stands in the sheet
 *
 * @param index - The place of the TextDraw in the document
 * @param property - The property
 * @param component - Which of its numbers
 * @param isInherited - Whether to leave the rule's own declarations out
 * @returns The value as it is written, or null when nobody wrote one
 */
function find(index: number, property: Parameters<typeof findSheetValue>[2], component?: number, isInherited?: boolean): string | null {
  const value = findSheetValue(outline, index, property, component, isInherited);

  return value === null ? null : SOURCE.slice(value.start, value.end);
}

describe("findSheetValue", () => {
  it("should find a value in the rule's own block", () => {
    expect(find(0, ESheetProperty.POSITION, 0)).toBe("8");
    expect(find(0, ESheetProperty.POSITION, 1)).toBe("4");
    expect(find(2, ESheetProperty.SHADOW)).toBe("0");
  });

  it("should tell where the value stands and what it set", () => {
    expect(findSheetValue(outline, 0, ESheetProperty.POSITION, 1)).toEqual({ kind: "number", value: 4, start: SOURCE.indexOf("8 4;") + 2, end: SOURCE.indexOf("8 4;") + 3 });
  });

  it("should find the last value of the block that could be read", () => {
    expect(find(0, ESheetProperty.COLOR)).toBe("green");
  });

  it("should find a value in the group right around the rule when the rule has none", () => {
    expect(find(1, ESheetProperty.COLOR)).toBe("blue");
    expect(find(2, ESheetProperty.COLOR)).toBe("red");
  });

  it("should find a value in the group around that when the nearer group has none", () => {
    expect(find(0, ESheetProperty.SHADOW)).toBe("1");
    expect(find(1, ESheetProperty.SHADOW)).toBe("1");
  });

  it("should look for each number of a property on its own", () => {
    expect(find(1, ESheetProperty.LETTER_SIZE, 0)).toBe("0.5");
    expect(find(1, ESheetProperty.LETTER_SIZE, 1)).toBe("1.2");
  });

  it("should take the first number when none is named", () => {
    expect(find(1, ESheetProperty.LETTER_SIZE)).toBe("0.5");
  });

  it("should find nothing where nobody wrote a value", () => {
    expect(find(0, ESheetProperty.OUTLINE)).toBeNull();
    expect(find(3, ESheetProperty.COLOR)).toBeNull();
    expect(find(3, ESheetProperty.SHADOW)).toBeNull();
    expect(find(0, ESheetProperty.POSITION, 2)).toBeNull();
  });

  it("should leave the rule's own block out when asked what the groups give", () => {
    expect(find(0, ESheetProperty.COLOR, 0, true)).toBe("blue");
    expect(find(2, ESheetProperty.SHADOW, 0, true)).toBe("1");
    expect(find(0, ESheetProperty.POSITION, 0, true)).toBeNull();
    expect(find(3, ESheetProperty.COLOR, 0, true)).toBeNull();
  });

  it("should find the origin of the nearest group that writes one, when asked for an origin", () => {
    expect(find(0, ESheetProperty.ORIGIN)).toBe("200");
    expect(find(0, ESheetProperty.ORIGIN, 1)).toBe("140");
    expect(find(3, ESheetProperty.ORIGIN)).toBeNull();
  });

  it("should find nothing for a TextDraw the document does not have", () => {
    expect(find(4, ESheetProperty.COLOR)).toBeNull();
    expect(find(-1, ESheetProperty.COLOR)).toBeNull();
  });
});
