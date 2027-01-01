import type { TGamePart } from "@satd/game";

import { EGamePart } from "@satd/game";
import { t } from "@satd/language";



/**
 * @description
 * What each thing the editor reads of a game folder is called where what was found is listed,
 * with where the game keeps it
 */
export const GAME_PART_TITLES: Readonly<Record<TGamePart, readonly [title: string, where: string]>> = {
  [EGamePart.FONT_DATA]: [t("gamePart.glyphWidths"), "data/fonts.dat"],
  [EGamePart.FONT_SHEETS]: [t("gamePart.fontSheets"), "models/fonts.txd"],
  [EGamePart.SPRITES]: [t("gamePart.spriteLibraries"), t("gamePart.modelsHudTxdModelsParticleTxdAnd")],
  [EGamePart.BUTTONS]: [t("gamePart.buttonPictures"), "models/pcbtns.txd"],
  [EGamePart.SAMP_SPRITES]: [t("gamePart.saMpSpriteLibraries"), t("gamePart.sampSamapsTxdAndSampVehicles128Txd")],
  [EGamePart.MODELS]: [t("gamePart.models"), t("gamePart.modelsGta3ImgSampSampImgAnd")],
};
