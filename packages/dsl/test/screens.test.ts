import { validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { parseSheet, printSheet } from "../src/index.ts";
import { SCREENS } from "./fixtures/screen.fixture.ts";



describe("the six screens of the reference", () => {
  it("should be six", () => {
    expect(SCREENS.map(screen => screen.title.charAt(0))).toEqual(["A", "B", "C", "D", "E", "F"]);
  });

  for (const screen of SCREENS) {
    describe(screen.title, () => {
      it("should parse with no problem", () => {
        expect(parseSheet(screen.source).problems).toEqual([]);
      });

      it("should be exactly its document", () => {
        expect(parseSheet(screen.source).document).toEqual(screen.document);
      });

      it("should be a document the model has nothing to say about", () => {
        expect(validateDocument(parseSheet(screen.source).document)).toEqual([]);
      });

      it("should come back from its print as the same document", () => {
        const printed = printSheet(screen.document);

        expect(parseSheet(printed)).toMatchObject({ document: screen.document, problems: [] });
        expect(printSheet(parseSheet(printed).document)).toBe(printed);
      });

      it("should have a rule in the outline for each of its TextDraws, where the name of each is written", () => {
        const { document, outline } = parseSheet(screen.source);

        expect(outline.rules.map(rule => screen.source.slice(rule.head.start, rule.head.end))).toEqual(document.textdraws.map(textdraw => textdraw.name));
      });
    });
  }

  it("should print screens A and E as they are written, which use nothing but plain rules", () => {
    const [welcome, , , , button] = SCREENS;

    expect(printSheet(welcome?.document ?? { version: 1, name: "", textdraws: [], groups: [], palettes: [] })).toBe(welcome?.source);
    expect(printSheet(button?.document ?? { version: 1, name: "", textdraws: [], groups: [], palettes: [] })).toBe(button?.source);
  });

  it("should print screen B as the reference shows it: plain rules, in the groups they stand in", () => {
    expect(printSheet(SCREENS[1]?.document ?? { version: 1, name: "", textdraws: [], groups: [], palettes: [] })).toBe(`@name "Bank";

@group panel {
  back {
    position: 200 140;
    letter-size: 0.48 7;
    text-size: 440 0;
    use-box: true;
    box-color: #000000B4;
  }

  title {
    text: "Bank of San Andreas";
    position: 208 144;
    letter-size: 0.36 1.4;
    color: #F2C14EFF;
    font: 3;
  }

  @group body {
    balance {
      text: "Balance: ~g~$1,500";
      position: 208 166;
      letter-size: 0.25 1;
      shadow: 1;
    }

    debt {
      text: "Debt: ~r~$200";
      position: 208 178;
      letter-size: 0.25 1;
      shadow: 1;
    }
  }
}
`);
  });

  it("should put the five rows of screen C 18 apart, each with what the group shares", () => {
    const { textdraws } = parseSheet(SCREENS[2]?.source ?? "").document;

    expect(textdraws.map(textdraw => [textdraw.position.x, textdraw.position.y, textdraw.outline, textdraw.font])).toEqual([[320, 150, 1, 2], [320, 168, 1, 2], [320, 186, 1, 2], [320, 204, 1, 2], [320, 222, 1, 2]]);
  });

  it("should hold the text of screen E with its tokens, its quote, its backslash and its accented letter", () => {
    expect(parseSheet(SCREENS[4]?.source ?? "").document.textdraws[0]?.text).toBe("~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\");
  });

  it("should make screen F of screen B with three colors changed and nothing else", () => {
    const panel = parseSheet(SCREENS[1]?.source ?? "").document.textdraws;
    const themed = parseSheet(SCREENS[5]?.source ?? "").document.textdraws;

    expect(themed.map(textdraw => ({ ...textdraw, color: 0, boxColor: 0 }))).toEqual(panel.map(textdraw => ({ ...textdraw, color: 0, boxColor: 0 })));
    expect(themed.map(textdraw => [textdraw.color, textdraw.boxColor])).toEqual([[0xE1E1E1FF, 0x1D3557E6], [0xF1FAEEFF, 0x80808080], [0xA8DADCFF, 0x80808080], [0xA8DADCFF, 0x80808080]]);
  });

  it("should move the whole panel of screen B by the two numbers of its origin, and keep the width of its box", () => {
    const moved = parseSheet((SCREENS[1]?.source ?? "").replace("origin: 200 140;", "origin: 160 160;")).document.textdraws;

    expect(moved.map(textdraw => [textdraw.position.x, textdraw.position.y])).toEqual([[160, 160], [168, 164], [168, 186], [168, 198]]);
    expect(moved[0]?.textSize.x).toBe(400);
  });
});
