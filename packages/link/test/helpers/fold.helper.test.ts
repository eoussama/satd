import { parseSheet, printSheet } from "@satd/dsl";
import { TEMPLATES } from "@satd/template";
import { describe, expect, it } from "vitest";
import { foldSheet, unfoldSheet } from "../../src/index.ts";



/**
 * @description
 * A button as the editor writes one
 */
const BUTTON = unfoldSheet("@group buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  piece-settings: \"text\" \"Buy\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" 6;\n}\n");

describe("foldSheet", () => {
  it.each(TEMPLATES.map(({ id, sheet }) => [id, sheet] as const))("should write the template %s shorter, and have all of it back", (_, sheet) => {
    const folded = foldSheet(sheet);

    expect(folded.length).toBeLessThan(sheet.length * 0.85);
    // What each player has of their own is said once for the group then, and not for each part.
    expect(printSheet(parseSheet(unfoldSheet(folded)).document)).toBe(sheet);
  });

  it("should leave out what a button is made of, and say how its parts are called", () => {
    const folded = foldSheet(BUTTON);

    expect(folded).toContain("piece-names: \"buy_*\";");
    expect(folded).not.toContain("part:");
    expect(unfoldSheet(folded)).toBe(BUTTON);
  });

  it("should keep for whom it is", () => {
    const text = BUTTON.replaceAll(/(\n {4})part:/g, "$1scope: player;$1part:");
    const folded = foldSheet(text);

    expect(folded).not.toContain("part:");
    expect(printSheet(parseSheet(unfoldSheet(folded)).document)).toBe(printSheet(parseSheet(text).document));
  });

  it("should keep the whole of a button somebody changed something on", () => {
    for (const [was, is] of [
      ["text: \"Buy\";\n", "text: \"Sell\";\n    own: \"text\";\n"],
      ["buy_fill {", "my_fill {"],
      ["buy_fill {", "buy_fill {\n    id: \"other\";"],
      ["buy_fill {", "buy_fill { // the middle"],
      ["part: \"button_fill\";", "part: \"button_fill\";\n    scope: player;"],
      ["\n  buy_fill {", "\n  /* the middle */\n  buy_fill {"],
      ["@group buy {", "@group buy {\n  shadow: 2;"],
      ["@group buy {", "@group buy {\n  origin: 2 2;"],
    ] as const) {
      const text = BUTTON.replace(was, is);

      expect(text).not.toBe(BUTTON);
      expect(foldSheet(text), is).toBe(text);
    }
  });

  it("should keep a button a part was taken out of, or put in another order", () => {
    const { document } = parseSheet(BUTTON);
    const reversed = printSheet({ ...document, textdraws: document.textdraws.toReversed() });
    const less = printSheet({ ...document, textdraws: document.textdraws.slice(1) });

    expect(foldSheet(reversed)).toBe(reversed);
    expect(foldSheet(less)).toBe(less);
  });

  it("should fold a button that is among other things, and leave those as they are written", () => {
    const text = `// A shop\n@group shop {\n  title { text: "Shop"; } // what it is\n\n${BUTTON.replaceAll(/^(?=.)/gm, "  ")}\n  last { text: "x"; }\n}\n`;
    const folded = foldSheet(text);

    expect(folded.length).toBeLessThan(text.length);
    expect(folded).toContain("title { text: \"Shop\"; } // what it is");
    expect(unfoldSheet(folded)).toBe(text);
  });

  it("should give back a text with nothing ready-made in it, whatever is wrong with it", () => {
    for (const text of ["", "buy {\n  text: \"Buy\";\n}\n", "@group {", "}}} piece: 1", "\u0000"]) {
      expect(foldSheet(text)).toBe(text);
    }
  });
});
