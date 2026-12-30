import type { ICopy, IDocument, IGroup } from "@satd/model";

import { createDocument, createTextDraw, EOwnField, ungroupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetEditKind } from "../../src/enums/edit-kind.enum.ts";
import { ESheetProblemCode } from "../../src/enums/problem-code.enum.ts";
import { applySheetChanges } from "../../src/helpers/change.helper.ts";
import { formatSheetOwn, formatSheetParts, parseSheetOwn, parseSheetParts, writeSheetCopies } from "../../src/helpers/copy.helper.ts";
import { editSheet } from "../../src/helpers/edit.helper.ts";
import { printSheet } from "../../src/helpers/print.helper.ts";
import { parseSheet } from "../../src/helpers/sheet.helper.ts";



const COPY: ICopy = { prefab: "p4k9x2", name: "Button", version: 1_798_629_482_123, place: { x: 200, y: Math.fround(140.1) }, scale: { x: 1, y: 1 }, without: [], isArranged: false };

const DOCUMENT: IDocument = createDocument({
  name: "",
  textdraws: [
    createTextDraw({ id: "buy_back", name: "buy_back", group: "Buy", part: "back" }),
    createTextDraw({ id: "buy_label", name: "buy_label", group: "Text", part: "label", own: ["text", "color"], text: "Buy", color: 0xFF0000FF }),
  ],
  groups: [{ id: "Buy", name: "Buy", group: null, copy: COPY }, { id: "Text", name: "Text", group: "Buy", part: "text" }],
});

const PRINTED = `@group Buy {
  prefab: "Button" "p4k9x2";
  prefab-version: 1798629482123;
  prefab-place: 200 140.1;

  buy_back {
    part: "back";
  }

  @group Text {
    part: "text";

    buy_label {
      part: "label";
      own: "text, color";
      text: "Buy";
      color: #FF0000FF;
    }
  }
}
`;

/**
 * @description
 * Read what is wrong with a text
 *
 * @param source - The text
 * @returns The code and the message of each problem
 */
function problems(source: string): Array<readonly [string, string]> {
  return parseSheet(source).problems.map(({ code, message }) => [code, message]);
}

/**
 * @description
 * Have the groups of a text say what those of a document do of their prefab
 *
 * @param source - The text
 * @param groups - What each says, by its id
 * @returns The text after that
 */
function write(source: string, groups: Readonly<Record<string, Pick<IGroup, "copy" | "part">>>): string {
  const { outline } = parseSheet(source);

  return applySheetChanges(source, writeSheetCopies(source, outline, { groups: Object.entries(groups).map(([id, said]) => ({ id, name: id, group: null, ...said })) }));
}

describe("a copy of a prefab in a sheet", () => {
  it("should be printed with what it follows first, then which part each thing in it is and what of it is its own", () => {
    expect(printSheet(DOCUMENT)).toBe(PRINTED);
  });

  it("should be the very copy when the print is read", () => {
    const { document, problems: none } = parseSheet(PRINTED);

    expect(document).toEqual(DOCUMENT);
    expect(none).toEqual([]);
  });

  it("should say how large it is, what was taken out and that it was arranged only where that is so", () => {
    const changed: IDocument = { ...DOCUMENT, groups: [{ ...DOCUMENT.groups[0]!, copy: { ...COPY, scale: { x: 2, y: 0.5 }, without: ["icon", "a, b"], isArranged: true } }, DOCUMENT.groups[1]!] };
    const printed = printSheet(changed);

    expect(printed).toContain("  prefab-scale: 2 0.5;\n  prefab-without: \"icon, a\\\\, b\";\n  prefab-arranged: true;\n\n");
    expect(parseSheet(printed).document).toEqual(changed);
  });

  it("should give nothing of that to the rules in it, nor a part outside of every copy", () => {
    const { document, problems: found } = parseSheet("@group a { prefab: \"B\" \"b\"; part: \"x\"; r { } }\ns { part: \"y\"; }");

    expect(document.textdraws.map(textdraw => textdraw.part)).toEqual([undefined, undefined]);
    // A copy with no part of its prefab in it is a plain group.
    expect(document.groups).toEqual([{ id: "a", name: "a", group: null }]);
    expect(found).toEqual([]);
  });

  it("should be able to be a part that is named by an empty text, as a group nobody named is", () => {
    const unnamed: IDocument = { ...DOCUMENT, groups: [DOCUMENT.groups[0]!, { ...DOCUMENT.groups[1]!, part: "" }] };

    expect(printSheet(unnamed)).toContain("  part: \"\";\n");
    expect(parseSheet(printSheet(unnamed)).document).toEqual(unnamed);
  });

  it("should be none that does not say of which prefab it is", () => {
    const { document } = parseSheet("@group a { prefab: \"Button\"; r { part: \"x\"; } }");

    expect(document.groups).toEqual([{ id: "a", name: "a", group: null }]);
    expect(problems("@group a { prefab: \"Button\"; r { } }")[0]?.[0]).toBe(ESheetProblemCode.WRONG_VALUE_COUNT);
  });

  it("should tell what stands where it cannot, and a name that is of no property", () => {
    expect(problems("a { prefab: \"B\" \"b\"; }")).toEqual([[ESheetProblemCode.MISPLACED_PROPERTY, "Only a group is a copy of a prefab, and has prefab."]]);
    expect(problems("@group a { own: \"text\"; b { } }")).toEqual([[ESheetProblemCode.MISPLACED_PROPERTY, "Each rule says by itself what of it is its own."]]);
    expect(problems("a { own: \"text, colr\"; }")).toEqual([[ESheetProblemCode.INVALID_VALUE, "own takes the names of properties, and \"colr\" is none that can be its own. Did you mean color?"]]);
    expect(problems("a { own: color; }")).toEqual([[ESheetProblemCode.INVALID_VALUE, "own takes the names of properties between double quotes, and color is a word."]]);
  });
});

describe("what is a copy's own, as a text", () => {
  it("should be the names of the properties, in the order they are printed in", () => {
    expect(formatSheetOwn(Object.values(EOwnField))).toBe("scope, text, position, letter-size, text-size, alignment, color, use-box, box-color, shadow, outline, background-color, font, proportional, selectable, preview-model, preview-rotation, preview-zoom, preview-vehicle-colors");
    expect(parseSheetOwn(formatSheetOwn(Object.values(EOwnField)))).toEqual([Object.values(EOwnField), null]);
    expect(parseSheetOwn(" color,text ,, blur")).toEqual([["text", "color"], "blur"]);
  });

  it("should give the ids of parts back, whatever is in them", () => {
    const parts = ["icon", "my row", "a,b", "c\\", "row#2", "", "0", "\\0"];

    expect(parseSheetParts(formatSheetParts(parts))).toEqual(parts);
    expect(parseSheetParts("")).toEqual([]);
    expect(parseSheetParts("a, ,a")).toEqual(["a"]);
  });
});

describe("writing what a group says of its prefab", () => {
  it("should put it under the brace, with a blank line before what is in the group, and take it out again", () => {
    const plain = "@group g { // buttons\n  a {\n  }\n}\n";
    const copied = write(plain, { g: { copy: COPY } });

    expect(copied).toBe("@group g { // buttons\n  prefab: \"Button\" \"p4k9x2\";\n  prefab-version: 1798629482123;\n  prefab-place: 200 140.1;\n\n  a {\n  }\n}\n");
    expect(write(copied, { g: {} })).toBe(plain);
    expect(write(copied, { g: { copy: COPY } })).toBe(copied);
  });

  it("should replace what changed alone, and leave the comments and what the group shares", () => {
    const source = "@group g {\n  shadow: 0;\n  prefab: \"Button\" \"p4k9x2\"; // mine\n  prefab-version: 5;\n  prefab-place: 1 2;\n  prefab-scale: 2 2;\n\n  a { }\n}\n";

    expect(write(source, { g: { copy: { ...COPY, version: 6, without: ["icon"] } } })).toBe("@group g {\n  shadow: 0;\n  prefab: \"Button\" \"p4k9x2\"; // mine\n  prefab-version: 6;\n  prefab-place: 200 140.1;\n  prefab-without: \"icon\";\n\n  a { }\n}\n");
    expect(write(source, { g: {} })).toBe("@group g {\n  shadow: 0;\n  // mine\n\n  a { }\n}\n");
  });

  it("should stay on the line of a group that is written on one", () => {
    expect(write("@group g { a { } }", { g: { part: "text" } })).toBe("@group g { part: \"text\"; a { } }");
    expect(write("@group g { part: \"x\"; a { } }", { g: { part: "y" } })).toBe("@group g { part: \"y\"; a { } }");
    expect(write("@group g { part: \"x\"; a { } }", { g: {} })).toBe("@group g { a { } }");
  });

  it("should be done with what is done to the groups, and to the rules in them", () => {
    const [, edited] = editSheet(PRINTED, [{ kind: ESheetEditKind.UNGROUP, id: "Buy" }]);

    expect(edited?.reprinted).toBe(false);
    expect(edited?.source).toBe("buy_back {\n}\n\n@group Text {\n  buy_label {\n    text: \"Buy\";\n    color: #FF0000FF;\n  }\n}\n");
    expect(edited?.sheet.document).toEqual(ungroupMembers(DOCUMENT, ["Buy"]));

    const [, own] = editSheet(PRINTED, [{ kind: ESheetEditKind.SET, id: "buy_back", fields: { color: 0x00FF00FF, part: "back", own: ["color"] } }]);

    expect(own?.source).toContain("  buy_back {\n    part: \"back\";\n    own: \"color\";\n    color: #00FF00FF;\n  }\n");
    expect(own?.effects).toEqual([]);
  });

  it("should be left as it is where something else is edited, though it means nothing", () => {
    const source = "@group a {\n  prefab: \"B\" \"b\";\n  part: \"y\";\n  r { part: \"\"; }\n  s { }\n}\n@group b { prefab: \"B\" \"b\"; t { } }\n";

    expect(editSheet(source, [{ kind: ESheetEditKind.SET, id: "t", fields: { shadow: 0 } }])[1]?.source).toBe(source.replace("t { }", "t { shadow: 0; }"));
  });

  it("should be a plain group in the text too once the last part of it was made none", () => {
    const [, loose] = editSheet("@group a {\n  prefab: \"B\" \"b\";\n  prefab-version: 1;\n  prefab-place: 0 0;\n\n  // Mine\n  r {\n    part: \"x\";\n    own: \"text\";\n  }\n}\n", [{ kind: ESheetEditKind.SET, id: "r", fields: { part: undefined, own: undefined } }]);

    expect(loose?.source).toBe("@group a {\n  // Mine\n  r {\n  }\n}\n");
  });
});
