import * as z from "zod/v4";
import { showScreen } from "../core/look.helper.ts";
import { AREA, SIZE, SOURCE } from "../core/schema.helper.ts";
import { readScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Shows a screen as a player sees it
 */
export const lookTool = createTool({
  name: "look_at_screen",
  title: "Look at a screen",
  description: "See a screen as a player does, with what is wrong with it: whole, or a part of it close up with `area`, on a screen of any size, over a picture of the game with `behind`.",
  input: z.object({
    ...SOURCE,
    ...SIZE,
    area: AREA.optional().describe("The part to see close up, in the units of the screen, which is 640 wide and 448 high."),
    behind: z.string().optional().describe("The path of a PNG or JPEG that lies behind the screen, such as a screenshot of the game. A plain sky and ground do otherwise."),
  }),
  isReading: true,
  run: async (given, game) => showScreen(await readScreen(given), game, given),
});
