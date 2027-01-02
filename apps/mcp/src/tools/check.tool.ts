import * as z from "zod/v4";
import { checkScreen, writeFindings } from "../core/check.helper.ts";
import { SOURCE } from "../core/schema.helper.ts";
import { readScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Says what is wrong with a screen
 */
export const checkTool = createTool({
  name: "check_screen",
  title: "Check a screen",
  description: "Everything that is wrong with a screen, without a picture: lines that are written wrong, limits of the server, letters the game lacks, texts that run over their panel or over one another, what is hidden or off the screen, and what is hard to click. write_screen and look_at_screen tell the same beside their picture.",
  input: z.object(SOURCE),
  isReading: true,
  run: async (given, game) => ({ text: writeFindings(checkScreen(await readScreen(given), game)), picture: null }),
});
