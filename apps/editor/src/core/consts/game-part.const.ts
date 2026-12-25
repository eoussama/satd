import type { TGamePart } from "@satd/game";

import { EGamePart } from "@satd/game";



/**
 * @description
 * What each thing the editor reads of a game folder is called where what was found is listed,
 * with where the game keeps it
 */
export const GAME_PART_TITLES: Readonly<Record<TGamePart, readonly [title: string, where: string]>> = {
  [EGamePart.FONT_DATA]: ["Glyph widths", "data/fonts.dat"],
  [EGamePart.FONT_SHEETS]: ["Font sheets", "models/fonts.txd"],
  [EGamePart.SPRITES]: ["Sprite libraries", "models/hud.txd, models/particle.txd and models/txd"],
  [EGamePart.BUTTONS]: ["Button pictures", "models/pcbtns.txd"],
  [EGamePart.SAMP_SPRITES]: ["SA-MP sprite libraries", "SAMP/samaps.txd and SAMP/vehicles128.txd"],
  [EGamePart.MODELS]: ["Models", "models/gta3.img, SAMP/SAMP.img and what goes with them"],
};
