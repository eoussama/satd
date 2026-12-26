import type { IChatLine } from "../../src/index.ts";

import { describe, expect, it } from "vitest";
import { clampChatPage, getChatOutline, layoutChat, layoutTyping } from "../../src/index.ts";
import { toEdges } from "../builders/edges.builder.ts";
import { CLIENT_ROWS, SAMPLE_LINE } from "../tables/client.table.ts";
import { TYPING_SEEN } from "../tables/picture.table.ts";



/**
 * @description
 * Create a line of the server in white
 *
 * @param text - What it says
 * @returns The line
 */
function createLine(text: string): IChatLine {
  return { author: null, words: [{ text, color: 0xFFFFFFFF }] };
}

describe("the chat", () => {
  it.each(CLIENT_ROWS)("should start at 45, 10 and go down by the step of its font on $screen.width by $screen.height", ({ screen, chat }) => {
    const { lines, outline } = layoutChat(screen, Array.from({ length: 10 }, () => createLine(SAMPLE_LINE)), 10);

    expect(outline).toBe(chat.outline);
    expect(lines.map(line => line.top)).toEqual(Array.from({ length: 10 }, (_, index) => 10 + index * chat.step));
    expect(lines.every(line => line.letters[0]?.x === 45 && line.end === chat.end)).toBe(true);
  });

  it("should be filled from the bottom of the page", () => {
    const { lines } = layoutChat({ width: 1920, height: 1080 }, [createLine("one"), createLine("two")], 10);

    expect(lines.map(line => line.top)).toEqual([170, 190]);
  });

  it("should show the newest lines where there are more than a page has", () => {
    const { lines } = layoutChat({ width: 1920, height: 1080 }, Array.from({ length: 25 }, (_, index) => createLine(String(index % 10))), 20);

    expect(lines).toHaveLength(20);
    expect(lines[0]).toMatchObject({ top: 10, letters: [{ character: "5" }] });
    expect(lines.at(-1)).toMatchObject({ top: 390, letters: [{ character: "4" }] });
  });

  it("should have what a player says five pixels after the colon behind the name, each in its own color", () => {
    const [line] = layoutChat({ width: 1024, height: 768 }, [{ author: { text: "Me", color: 0xFF0000FF }, words: [{ text: "h", color: 0xFFFFFFFF }, { text: "i", color: 0x00FF00FF }] }], 10).lines;

    expect(line?.letters.map(({ character, color }) => [character, color])).toEqual([["M", 0xFF0000FF], ["e", 0xFF0000FF], [":", 0xFF0000FF], ["h", 0xFFFFFFFF], ["i", 0x00FF00FF]]);
    expect((line?.letters[3]?.x ?? 0) - (line?.letters[2]?.x ?? 0)).toBe(4 + 5);
  });

  it("should have an outline of one pixel up to a width of 1280, and of two from there on", () => {
    expect([1280, 1281].map(width => getChatOutline({ width, height: 720 }))).toEqual([1, 2]);
  });

  it("should take from 10 to 20 lines, as the client does", () => {
    expect([3, 10, 14.6, 20, 99, Number.NaN].map(clampChatPage)).toEqual([10, 10, 15, 20, 20, 10]);
  });
});

describe("the line a player types in", () => {
  it.each(CLIENT_ROWS)("should open under the chat, with the bar beside it, on $screen.width by $screen.height", ({ screen, pages }) => {
    for (const { page, box, bar, thumb } of pages) {
      const typing = layoutTyping(screen, page);

      expect([toEdges(typing.box), toEdges(typing.bar), toEdges(typing.thumb)]).toEqual([box, bar, thumb]);
    }
  });

  it.each(TYPING_SEEN)("should be where the picture of the game at $screen.width by $screen.height has it", ({ screen, box, bar }) => {
    const typing = layoutTyping(screen, 10);

    expect([toEdges(typing.box), toEdges(typing.bar)]).toEqual([box, bar]);
  });

  it("should have the cursor nine pixels in, and an arrow at each end of the bar", () => {
    const { box, cursor, bar, up, down } = layoutTyping({ width: 1920, height: 1080 }, 10);

    expect(toEdges(cursor)).toEqual([box.left + 9, box.top + 9, box.left + 11, box.bottom - 9]);
    expect([up.top, up.bottom, down.top, down.bottom]).toEqual([bar.top, bar.top + 20, bar.bottom - 20, bar.bottom]);
  });
});
