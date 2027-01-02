import * as z from "zod/v4";
import { buildGuide } from "../core/guide.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Tells an AI how a screen is written
 */
export const guideTool = createTool({
  name: "get_guide",
  title: "Read how screens are written",
  description: "How a TextDraw screen is written as text: the format, the sizes, what comes ready-made, and two whole examples. Read it once before you write or change a screen. Nothing else tells you the format, and it is neither CSS nor Pawn.",
  input: z.object({}),
  isReading: true,
  run: async () => ({ text: buildGuide(), picture: null }),
});
