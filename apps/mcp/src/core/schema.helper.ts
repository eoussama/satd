import * as z from "zod/v4";
import { SCREEN_HEIGHT, SCREEN_MAX, SCREEN_WIDTH } from "../consts/index.ts";



/**
 * @description
 * What hands a tool a screen
 */
export const SOURCE = {
  file: z.string().optional().describe("The path of the .tds file the screen is in. Give this or `text`."),
  text: z.string().optional().describe("The screen as text, where it is in no file."),
};

/**
 * @description
 * What says how large the screen of a player is
 */
export const SIZE = {
  width: z.int().min(320).max(SCREEN_MAX).default(SCREEN_WIDTH).describe("How many pixels wide the player's screen is."),
  height: z.int().min(240).max(SCREEN_MAX).default(SCREEN_HEIGHT).describe("How many pixels high it is. A screen of 4:3, such as 1024 by 768, shows everything narrower."),
};

/**
 * @description
 * A part of the canvas
 */
export const AREA = z.object({ x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive() });
