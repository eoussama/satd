import { TEMPLATES } from "@satd/template";
import { describe, expect, it } from "vitest";
import { checkScreen, writeFindings } from "../../src/core/check.helper.ts";
import { placeAll } from "../../src/core/place.helper.ts";
import { parseScreen } from "../../src/core/screen.helper.ts";
import { BANK, STAND_IN } from "../builders/screen.builder.ts";



/**
 * @description
 * Check a screen, and leave out what is no more than good to know
 *
 * @param text - The screen, as text
 * @returns What is wrong with it, each as its name and what is said
 */
function check(text: string): Array<string> {
  return checkScreen(parseScreen(text), STAND_IN).filter(({ severity }) => severity !== "note").map(({ message, name, severity }) => `${severity} ${name ?? "-"}: ${message}`);
}

const PANEL = "back { position: 200 200; text-size: 300 0; letter-size: 0 6; use-box: true; box-color: #10141FCC; }\n";

describe("checkScreen", () => {
  it("should find nothing wrong with a screen that is well made, nor with any template", () => {
    expect(check(BANK)).toEqual([]);

    for (const { id, sheet } of TEMPLATES) {
      expect([id, check(sheet)]).toEqual([id, []]);
    }
  });

  it("should tell of what is written wrong, by where it is", () => {
    expect(check("a { text: \"x\"; width: 4; }")).toEqual([expect.stringMatching(/^error -: Line 1, column \d+: There is no property "width"/)]);
  });

  it("should tell of a letter the game has none for", () => {
    expect(check("a { text: \"žluť\"; position: 320 200; }")).toEqual(["error a: The game has no \"ž\", \"ť\" and leaves them out. Write the text with the letters of English and of western Europe."]);
  });

  it("should tell by how much a text runs over its panel", () => {
    expect(check(`${PANEL}a { text: "A text that is far too long"; position: 205 205; letter-size: 0.3 1.2; text-size: 600 0; shadow: 0; }`)).toEqual([expect.stringMatching(/^warning a: The text runs [\d.]+ units over its right edge \(back\)\. It is [\d.]+ wide/)]);
  });

  it("should tell of one that is aligned by an end which is beside the panel", () => {
    expect(check(`${PANEL}a { text: "$1,200"; position: 312 205; alignment: right; letter-size: 0.3 1.2; shadow: 0; }`)).toEqual([expect.stringMatching(/^warning a: The text runs [\d.]+ units over its right edge \(back\)/)]);
  });

  it("should tell of a text nobody can read on what it lies on", () => {
    expect(check(`${PANEL}a { text: "Dark"; position: 205 205; letter-size: 0.3 1.2; color: #20242F; shadow: 0; }`)).toEqual([expect.stringMatching(/^warning a: The text is hardly seen on back/)]);
  });

  it("should tell of two texts over one another, and not of one that is there twice on purpose", () => {
    const text = "a { text: \"First words\"; position: 300 200; }\nb { text: \"Second words\"; position: 305 203; }";

    expect(check(text)).toEqual([expect.stringMatching(/^warning b: It lies over the text of a: the two share/)]);
    expect(check(text.replace("Second", "First"))).toEqual([]);
  });

  it("should tell of what is off the screen, runs off it, or is hidden", () => {
    expect(check("a { text: \"x\"; position: 700 20; }")).toEqual([expect.stringMatching(/^error a: It is off the screen/)]);
    // One the client makes nothing of is where it was put.
    expect(check(`a { text: "${"x".repeat(900)}"; position: 200 100; }`).join("\n")).not.toContain("off the screen");
    expect(check(`a { text: "${"x".repeat(900)}"; position: 200 100; }`).length).toBeGreaterThan(0);
    expect(check("a { text: \"A long text\"; position: 600 200; text-size: 900 0; }")).toEqual([expect.stringMatching(/^warning a: The text runs off the screen, [\d.]+ units over its right edge/)]);
    expect(check("a { text: \"Hidden\"; position: 320 200; }\nb { font: 4; text: \"LD_SPAC:white\"; position: 300 190; text-size: 200 80; }")).toEqual(["warning a: It is hidden: b is written after it and lies over it. Write it after b."]);
  });

  it("should tell of what is hidden on a smaller screen alone, once for all that comes ready-made", () => {
    const text = "back { position: 200 200; text-size: 300 0; letter-size: 0 6; use-box: true; box-color: #10141FFF; }\n";
    const frame = "@group picked { piece: frame 1; piece-place: 197.4 197.4 105.2 59.2; piece-screen: 1920 1080; piece-settings: \"thickness\" 1; }\n";

    expect(check(`${frame}${text}`)).toEqual(["warning picked: On a screen of 1280 by 720, where boxes reach a little farther: It is hidden: back is written after it and lies over it. Write it after back."]);
    expect(check(`${text}${frame}`)).toEqual([]);
  });

  it("should tell of a text that has too little room, or touches what is beside it", () => {
    const row = "a { text: \"Body armor\"; position: 205 205; letter-size: 0.25 1.1; text-size: 600 0; shadow: 0; }";

    expect(check(`${PANEL}${row}`)).toEqual([]);
    expect(check(`${PANEL}${row.replace("205 205", "201 246")}`)).toEqual([expect.stringMatching(/^warning a: The text is only [\d.]+ units from the left edge and [\d.]+ units from the bottom edge of back\. 8 to 12 look right\./)]);
    expect(check(`${PANEL}${row}\n@group buy { piece: button 1; piece-place: 205 213 80 18; piece-screen: 1920 1080; }`)).toEqual(["warning a: The text touches buy. Leave 2 units or more between them."]);
  });

  it("should tell nothing of a text on a button that fills up", () => {
    expect(check("back { font: 4; text: \"LD_SPAC:white\"; position: 300 200; text-size: 40 16; color: #10141F; }\nfull { font: 4; text: \"LD_SPAC:white\"; position: 300 209; text-size: 40 7; color: #2FA56B; }\na { text: \"E\"; position: 320 203; letter-size: 0.25 1; alignment: center; shadow: 0; }")).toEqual([]);
  });

  it("should tell of what is hard to click, and of two that share a place", () => {
    expect(check("a { text: \"Buy\"; position: 320 200; alignment: center; text-size: 3 80; selectable: true; }")).toEqual([expect.stringMatching(/^warning a: Players can click [\d.]+ by [\d.]+ units of it, which is hard to hit/)]);
    expect(check("a { text: \"Buy\"; position: 320 200; selectable: true; }\nb { text: \"Sell\"; position: 320 300; text-size: 400 20; selectable: true; }")).toEqual([expect.stringMatching(/^warning a: Players click it all over the screen, for it has no text-size of its own/)]);
    expect(check("a { text: \"Buy\"; position: 300 200; text-size: 380 20; selectable: true; }\nb { text: \"Sell\"; position: 340 210; text-size: 420 20; selectable: true; }")).toEqual([expect.stringMatching(/^warning a: What can be clicked of it lies under that of b/)]);
  });

  it("should say of a name that the includes of a script have it", () => {
    expect(check("main { text: \"x\"; position: 320 200; }")).toEqual([expect.stringMatching(/^error main: /)]);
  });

  it("should measure the last line as the game draws it, where a text wraps and where it ends in a break", () => {
    const [wrapped, broken, plain] = placeAll(parseScreen("a { text: \"buying guns is ok for all men\"; position: 320 100; text-size: 430 0; letter-size: 0.4 2; }\nb { text: \"gun~n~\"; position: 320 200; letter-size: 0.4 2; }\nc { text: \"men\"; position: 320 200; letter-size: 0.4 2; }").document, STAND_IN);
    const end = (placed = plain): number => ((placed?.letters?.y ?? 0) + (placed?.letters?.height ?? 0) - (placed?.textdraw.position.y ?? 0)) % 18;

    expect(end(broken)).toBeGreaterThan(end(plain) + 1);
    expect(end(wrapped)).toBeCloseTo(end(plain), 1);
  });

  it("should note what it lies over that the game shows, and that alone", () => {
    expect(checkScreen(parseScreen("a { text: \"Hello\"; position: 20 20; }"), STAND_IN)).toEqual([{ severity: "note", name: null, message: expect.stringMatching(/^The screen lies over the chat\. /) as string }]);
    expect(checkScreen(parseScreen("a { text: \"Hello\"; position: 320 200; }"), STAND_IN)).toEqual([]);
  });

  it("should tell of what matters most first", () => {
    const order = checkScreen(parseScreen("a { text: \"Hello\"; position: 20 20; }\nb { text: \"Hallo\"; position: 22 22; }\nc { text: \"x\"; position: 900 20; }"), STAND_IN).map(({ severity }) => severity);

    expect(order).toEqual(["error", "warning", "note"]);
  });
});

describe("writeFindings", () => {
  it("should write a line for each, and say so where there is none", () => {
    expect(writeFindings([])).toBe("Nothing is wrong with it.");
    expect(writeFindings([{ severity: "error", name: "a", message: "It is off." }, { severity: "note", name: null, message: "So." }])).toBe("- error in a: It is off.\n- note: So.");
  });
});
