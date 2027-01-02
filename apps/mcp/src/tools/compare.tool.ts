import * as z from "zod/v4";
import { REAL_LETTERS } from "../consts/index.ts";
import { compareScreen } from "../core/compare/compare.helper.ts";
import { readPictureFile } from "../core/look.helper.ts";
import { AREA, SOURCE } from "../core/schema.helper.ts";
import { readScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * How many things are told of, which are those that are farthest off
 */
const MOST = 25;

/**
 * @description
 * Holds a screen against a picture of one
 */
export const compareTool = createTool({
  name: "compare_with_picture",
  title: "Compare with a picture",
  description: "Hold a screen against a screenshot or a drawing it is to look like. You get a score from 0 to 100, what to change for each thing that is off (how far to move it, its color, the size of its letters), and both pictures with a frame around what is off. Only what the TextDraws cover counts, not the world behind them, and not what the picture has and the screen does not: look at the picture for that.",
  input: z.object({
    ...SOURCE,
    picture: z.string().describe("The path of the PNG or JPEG."),
    area: AREA.optional().describe("What of the screen the picture shows, in units of the 640 by 448 screen, where it is not a picture of all of it. A screenshot of the whole game needs none, whatever its size."),
  }),
  isReading: true,
  run: async (given, game) => {
    const screen = await readScreen(given);

    if (screen.document.textdraws.length === 0) {
      throw new Error(["There is no TextDraw in it, so there is nothing to compare.", ...screen.problems.slice(0, 5).map(({ line, message }) => `- line ${line}: ${message}`)].join("\n"));
    }

    const { compared, isStacked, picture, score } = await compareScreen(screen, await readPictureFile(given.picture), game, given.area);
    const off = compared.filter(({ hints }) => hints.length > 0);
    const lines = off.slice(0, MOST).map(({ hints, name, score: one }) => `- ${name} (${Math.round(one * 100)}): ${hints.join(" ")}`);

    return {
      text: [
        `${score} of 100. The picture is ${isStacked ? "on top, and the screen under it" : "on the left, and the screen on the right"}.`,
        compared.length === 0 ? "No TextDraw of the screen lies in what the picture shows, so nothing was compared. Say with `area` what of the screen it is a picture of." : off.length === 0 ? "Nothing of it is off. What is missing of 100 is too little to say what it is." : `What is off, the worst first:\n${lines.join("\n")}${off.length > MOST ? `\nand ${off.length - MOST} more.` : ""}`,
        ...game.folder === null ? [`The letters are stand-ins for the game's, so a text is never quite the same here, and about 80 is as close as it gets. ${REAL_LETTERS}`] : [],
      ].join("\n\n"),
      picture,
    };
  },
});
