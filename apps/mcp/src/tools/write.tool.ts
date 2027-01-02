import * as z from "zod/v4";
import { checkScreen, writeFindings } from "../core/check.helper.ts";
import { showScreen } from "../core/look.helper.ts";
import { SIZE } from "../core/schema.helper.ts";
import { parseScreen, writeScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * How much is told of what is wrong with a text that is no screen
 */
const MOST = 10;

/**
 * @description
 * Writes a screen into a file, and shows it
 */
export const writeTool = createTool({
  name: "write_screen",
  title: "Write a screen",
  description: "Write a whole screen into a .tds file, and get back what is wrong with it and a picture of it as the game draws it. Look at the picture and mend what you see before you say that it is done. For a small change of a large screen, edit the file with your own tools and call look_at_screen.",
  input: z.object({
    file: z.string().describe("The path of the .tds file, such as screens/shop.tds. It is made where there is none, and written over where it holds a screen."),
    text: z.string().default("").describe("The whole screen, as get_guide says it is written: this is what goes into the file."),
    ...SIZE,
  }),
  isReading: false,
  isReplacing: true,
  run: async ({ file, height, text, width }, game) => {
    if (text.trim() === "") {
      throw new Error("Give the whole screen as `text`: it is what is written into the file. To see a file that is there, use look_at_screen.");
    }

    const screen = parseScreen(text);

    if (!screen.isScreen) {
      throw new Error(`That is no screen, so nothing was written. Read get_guide for how one is written.\n\n${writeFindings(checkScreen(screen, game).slice(0, MOST))}`);
    }

    const path = await writeScreen(file, screen);
    const { picture, text: said } = await showScreen(screen, game, { width, height });

    return { text: `Written to ${path}.\n\n${said}`, picture };
  },
});
