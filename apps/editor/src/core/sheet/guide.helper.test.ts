import type { ITextDraw } from "@satd/model";

import { parseSheet, SHEET_PROPERTIES } from "@satd/dsl";
import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { ELayoutKind, layoutTextDraw } from "@satd/layout";
import { unfoldSheet } from "@satd/link";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEFAULT_TEXTDRAW, EAlignment, EFont, EPieceValue, formatHexColor, MAX_GLOBAL_TEXTDRAWS, MAX_NAME_LENGTH, MAX_PLAYER_TEXTDRAWS, MAX_TEXT_LENGTH, MAX_TEXTURES, PIECE_SETTINGS, validateDocument } from "@satd/model";
import { isIncludeName } from "@satd/pawn";
import { describe, expect, it } from "vitest";
import { layOut } from "../../test/layout.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { buildGuide } from "./guide.helper.ts";



const GUIDE = buildGuide(null);

/**
 * @description
 * The examples of the guide, each as the text it is
 */
const EXAMPLES = [...GUIDE.matchAll(/```text\n([\s\S]*?)```/g)].map(([, source = ""]) => source);

/**
 * @description
 * Screens of the shapes players have: the padding of a box is another part of each
 */
const SCREENS = [{ width: 1920, height: 1080 }, { width: 1024, height: 768 }, { width: 2560, height: 1080 }];

/**
 * @description
 * Read the row of a property in the table of the guide
 *
 * @param name - The property
 * @returns The cells of the row, or none when the table does not have it
 */
function readRow(name: string): Array<string> {
  const row = GUIDE.split("\n").find(line => line.startsWith(`| \`${name}\` `)) ?? "";

  return row.split("|").slice(1, -1).map(cell => cell.trim());
}

describe("the guide for AI chats", () => {
  it("should fit in one paste and stand by itself: under 2,900 words, with no link to follow", () => {
    expect(GUIDE.split(/\s+/).length).toBeLessThan(2900);
    expect(GUIDE).not.toMatch(/\]\(|https?:/);
  });

  it("should have two complete screens among its examples", () => {
    expect(EXAMPLES.map(parseSheet).filter(({ document }) => document.name !== "" && document.textdraws.length > 5).map(({ document }) => document.name)).toEqual(["Speedometer", "Weapon shop"]);
  });

  it.each(EXAMPLES)("should have examples that are read whole, with nothing to say of them: %#", (source) => {
    // What comes ready-made is written out as it is pasted.
    const { document, problems } = parseSheet(unfoldSheet(source));

    expect(problems).toEqual([]);
    expect(validateDocument(document)).toEqual([]);
    expect(document.textdraws.filter(textdraw => isIncludeName(textdraw.name))).toEqual([]);
  });

  it.each(EXAMPLES)("should have examples in which everything is on the screen, and every text on what it lies on: %#", (source) => {
    const { textdraws } = parseSheet(source).document;

    for (const screen of SCREENS) {
      const [across, down] = [screen.width / CANVAS_WIDTH, screen.height / CANVAS_HEIGHT];
      const layout = layOut(textdraws, { screen });
      const places = textdraws.map(textdraw => [textdraw, getTextDrawBounds(textdraw, layout)] as const);
      const panel = places.find(([textdraw]) => textdraw.useBox && textdraw.text === DEFAULT_TEXTDRAW.text)?.[1] ?? { x: 0, y: 0, width: screen.width, height: screen.height };

      for (const [textdraw, { x, y, width, height }] of places) {
        // A drop of the pen past the edge is no fault: the last letter of a text ends with a little space.
        expect.soft([textdraw.name, x / across >= panel.x / across - 1, y / down >= panel.y / down - 1, (x + width) <= panel.x + panel.width + across, (y + height) <= panel.y + panel.height + down]).toEqual([textdraw.name, true, true, true, true]);
      }

      for (const textdraw of textdraws.filter(({ useBox }) => useBox)) {
        const laid = layoutTextDraw(textdraw, APPROXIMATE_FONT_DATA, screen);
        const [lines, box] = laid?.kind === ELayoutKind.TEXT ? [laid.lines, laid.box?.rectangle] : [[], undefined];

        // The game counts a line that is aligned to the left from the edge of the screen.
        const longest = Math.max(...lines.map(line => textdraw.alignment === EAlignment.LEFT ? line.width - line.x : line.width));

        expect(longest, textdraw.name).toBeLessThanOrEqual((box?.right ?? 0) - (box?.left ?? 0));
      }
    }
  });

  it("should name every property of the format, and none it does not have", () => {
    const known = SHEET_PROPERTIES.map(({ name }) => String(name));
    const table = (GUIDE.split("## What comes ready-made")[0] ?? "").split("\n").flatMap(line => /^\| `([a-z-]+)` +\|/.exec(line)?.[1] ?? []);
    const written = EXAMPLES.flatMap(source => [...source.matchAll(/(?:^|[{;])\s*([a-z-]+):/gm)].map(([, name = ""]) => name));

    // The id is the editor's own affair, and nobody writes one. What a copy says of its prefab, and what is ready-made of itself, is told in one line, for nobody to touch.
    expect(known.filter(name => name !== "id" && !GUIDE.includes(`\`${name.replace(/^(piece|prefab)-.*/, "$1")}`))).toEqual([]);
    expect([...table, ...written].filter(name => !known.includes(name))).toEqual([]);
  });

  it("should name everything that comes ready-made with each of its settings, and what those are when they are left out", () => {
    let count = 0;

    for (const [kind, settings] of Object.entries(PIECE_SETTINGS)) {
      const said = readRow(kind)[2] ?? "";

      for (const { initial, key, kind: type } of settings) {
        const value = new RegExp(`"${key}"\` (?:\`(#[0-9A-F]{6})\`|(\\d+))`).exec(said)?.slice(1).find(text => text !== undefined);

        expect(said, kind).toContain(`"${key}"`);
        count += value === undefined ? 0 : 1;
        expect([kind, key, value]).toEqual([kind, key, value === undefined ? undefined : type === EPieceValue.COLOR ? formatHexColor(Number(initial)).replace(/^0x(.{6})FF$/, "#$1") : String(initial)]);
      }
    }

    expect(count).toBeGreaterThan(15);
  });

  it("should say what is left out as it is", () => {
    const { alignment: _, ...defaults } = DEFAULT_TEXTDRAW;
    const read = (name: string): string => (readRow(name)[2] ?? "").replaceAll("`", "");
    const said: Array<readonly [string, string]> = [
      ["text", JSON.stringify(defaults.text)],
      ["position", `${defaults.position.x} ${defaults.position.y}`],
      ["letter-size", `${defaults.letterSize.x.toFixed(2)} ${defaults.letterSize.y.toFixed(2)}`],
      ["color", formatHexColor(defaults.color).replace(/^0x(.{6})FF$/, "#$1")],
      ["shadow", String(defaults.shadow)],
      ["outline", String(defaults.outline)],
      ["background-color", formatHexColor(defaults.backgroundColor).replace(/^0x(.{6})FF$/, "#$1")],
      ["use-box", String(defaults.useBox)],
      ["box-color", formatHexColor(defaults.boxColor).replace("0x", "#")],
      ["font", String(defaults.font)],
      ["selectable", String(defaults.selectable)],
    ];

    expect(said.map(([name]) => [name, read(name)])).toEqual(said);
  });

  it("should say the limits as they are", () => {
    expect(GUIDE).toContain(`${MAX_GLOBAL_TEXTDRAWS.toLocaleString("en-US")} global TextDraws and ${MAX_PLAYER_TEXTDRAWS} of each player, and ${MAX_TEXTURES} pictures and models on a screen.`);
    expect(GUIDE).toContain(`at most ${MAX_TEXT_LENGTH} characters`);
    expect(GUIDE).toContain(`at most ${MAX_NAME_LENGTH} characters, each name once`);
  });

  it("should give the letter size a panel needs for its height", () => {
    const [back] = parseSheet(EXAMPLES.find(source => source.startsWith("back {")) ?? "").document.textdraws as [ITextDraw];
    const laid = layoutTextDraw(back, APPROXIMATE_FONT_DATA, SCREENS[0]!);
    const box = laid?.kind === ELayoutKind.TEXT ? laid.box?.rectangle : null;

    expect(back.font).toBe(EFont.SUBTITLES);
    expect(back.letterSize.y).toBeCloseTo((120 - 3) / 9);
    expect(((box?.bottom ?? 0) - (box?.top ?? 0)) / (1080 / CANVAS_HEIGHT)).toBeCloseTo(120, 0);
  });

  it("should end with the text of the screen the user works on, when there is one", () => {
    const text = "@name \"Bank\";\n\nclock {\n  text: \"12:00\";\n}\n";
    const guide = buildGuide(text);

    expect(guide.startsWith(GUIDE.trimEnd())).toBe(true);
    expect(guide.endsWith(`\n\n\`\`\`text\n${text}\`\`\`\n`)).toBe(true);
  });
});
