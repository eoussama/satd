import type { IGameSource } from "../types/index.ts";

import { createDocument, createTextDraw } from "@satd/model";
import * as z from "zod/v4";
import { placeAll } from "../core/place.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * How large the letters are that a text is laid out with to find how large they can be
 */
const TRIED = 1;

/**
 * @description
 * How far down it is laid out
 */
const TOP = 100;

/**
 * @description
 * Tell how much room the letters of a text take
 *
 * @param text - The text
 * @param font - The font
 * @param size - How large its letters are
 * @param game - What the server draws with
 * @returns How wide it is, and how far under its position its letters begin and end, in units of the screen
 */
function measure(text: string, font: 0 | 1 | 2 | 3, size: readonly [x: number, y: number], game: IGameSource): readonly [width: number, top: number, bottom: number] {
  // It is laid out where nothing makes it wrap, and with nothing around its letters.
  const textdraw = createTextDraw({ id: "text", name: "text", text, font, position: { x: 0, y: TOP }, textSize: { x: 100_000, y: 0 }, letterSize: { x: size[0], y: size[1] }, shadow: 0, outline: 0 });
  const [placed] = placeAll(createDocument({ name: "text", textdraws: [textdraw] }), game);

  const { height = 0, width = 0, y = TOP } = placed?.letters ?? {};

  return [width, y - TOP, y + height - TOP];
}

/**
 * @description
 * Write a number with no more of its decimals than are of use
 *
 * @param value - The number
 * @param decimals - How many that are
 * @returns The number
 */
function write(value: number, decimals: number): string {
  return String(Number(value.toFixed(decimals)));
}

/**
 * @description
 * Tells how large texts are
 */
export const measureTool = createTool({
  name: "measure_text",
  title: "Measure texts",
  description: "How wide texts really are, where their letters stand under their position, and the largest letter-size that fits a width, all in the units of the screen. Use it where a text has to fit, as in a button or a table, and to put texts of two sizes on one line or in the middle of something.",
  input: z.object({
    texts: z.array(z.string().min(1).max(799)).min(1).max(60).describe("The texts, as they are written in a screen, with ~n~ and the codes of colors."),
    font: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(1).describe("The font."),
    size: z.tuple([z.number().positive(), z.number().positive()]).default([0.25, 1.1]).describe("The letter-size, x and y."),
    room: z.number().positive().optional().describe("How many units there are for the width. You are told the letter-size that fits each, and the one that fits all."),
  }),
  isReading: true,
  run: async ({ font, room, size, texts }, game) => {
    const lines = texts.map((text) => {
      const [width, top, bottom] = measure(text, font, size, game);

      return `- ${JSON.stringify(text)}: ${write(width, 1)} wide, its letters from ${write(top, 1)} to ${write(bottom, 1)} under its position${room === undefined || width <= room ? "" : `, which is ${write(width - room, 1)} too wide`}`;
    });
    const widest = Math.max(...texts.map(text => measure(text, font, [TRIED, TRIED], game)[0]));
    const most = room === undefined || widest === 0 ? null : Math.floor(room / widest * TRIED * 1000) / 1000;
    const letters = most === null ? null : Math.min(size[0], most);

    return {
      text: [
        `At letter-size: ${size.join(" ")}; in font ${font}:\n${lines.join("\n")}`,
        ...most === null || letters === null ? [] : [`The largest that fits all in ${write(room ?? 0, 1)} units is ${most} across${letters < size[0] ? `: letter-size: ${letters} ${write(size[1] * letters / size[0], 3)}; keeps the shape of the letters` : ", so they fit"}.`],
        ...game.folder === null ? ["Measured with letters that stand in for the game's: leave a tenth of room."] : [],
      ].join("\n\n"),
      picture: null,
    };
  },
});
