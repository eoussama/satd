import type { TPieceKind } from "@satd/model";

import { t } from "@satd/language";
import { EPieceKind } from "@satd/model";



/**
 * @description
 * What each kind is called that comes ready-made. A group of one is called that as it is put there, and the steps that change it have it in lower case.
 */
export const PIECE_TITLES: Readonly<Record<TPieceKind, string>> = {
  [EPieceKind.PANEL]: t("piece.roundedRectangle"),
  [EPieceKind.BUTTON]: t("piece.roundedButton"),
  [EPieceKind.FRAME]: t("piece.frame"),
  [EPieceKind.GRADIENT]: t("piece.gradient"),
  [EPieceKind.BAR]: t("piece.progressBar"),
  [EPieceKind.RADIAL]: t("piece.radialProgress"),
  [EPieceKind.WINDOW]: t("piece.window"),
};

/**
 * @description
 * What else each is found by in the command menu
 */
export const PIECE_WORDS: Readonly<Record<TPieceKind, string>> = {
  [EPieceKind.PANEL]: t("piece.shapePanelCardRoundCorners"),
  [EPieceKind.BUTTON]: t("piece.shapeRoundCornersClick"),
  [EPieceKind.FRAME]: t("piece.shapeBorderOutline"),
  [EPieceKind.GRADIENT]: t("piece.shapeFadeBlend"),
  [EPieceKind.BAR]: t("piece.healthLoadingMeterPercent"),
  [EPieceKind.RADIAL]: t("piece.healthLoadingMeterPercentRingCircleDots"),
  [EPieceKind.WINDOW]: t("piece.panelCardDialogHeaderTitleRoundCorners"),
};

/**
 * @description
 * All that comes ready-made, in the order it is offered
 */
export const PIECE_KINDS: ReadonlyArray<TPieceKind> = Object.values(EPieceKind);
