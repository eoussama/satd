import type { TSheetAtWord, TSheetProperty } from "@satd/dsl";

import type { ISheetHint } from "../types/sheet.type.ts";

import { ESheetAtWord, ESheetProperty } from "@satd/dsl";



/**
 * @description
 * What each property of the text means and what it takes, each in a line. What the text size means depends on the TextDraw,
 * which describeProperty of core/sheet/hint.helper.ts knows.
 */
export const SHEET_HINTS: Readonly<Record<TSheetProperty, ISheetHint>> = {
  [ESheetProperty.ID]: { takes: "\"text\"", means: "What tells it from the others in the editor. It is only needed where the name does not." },
  [ESheetProperty.SCOPE]: { takes: "global or player", means: "Who it is made for: the server, or each player." },
  [ESheetProperty.TEXT]: { takes: "\"text\"", means: "What it says, with the game's tokens such as ~r~ and ~n~. A sprite names its texture here, as library:texture." },
  [ESheetProperty.POSITION]: { takes: "x y", means: "Where it is anchored on the 640 by 448 canvas: the left end of a text, the middle of a centered one, the right end of one aligned right." },
  [ESheetProperty.LETTER_SIZE]: { takes: "x y", means: "How much its letters are scaled across and down. It is no font size: 0.48 1.12 is what a new one has." },
  [ESheetProperty.TEXT_SIZE]: { takes: "x y", means: "Where lines wrap and the box ends, or a width and a height. What each number is depends on the alignment and the font." },
  [ESheetProperty.ALIGNMENT]: { takes: "left, center or right", means: "The side its lines are aligned to." },
  [ESheetProperty.COLOR]: { takes: "#RRGGBBAA or a name", means: "The color of its letters, or the tint of a sprite and of a model preview." },
  [ESheetProperty.USE_BOX]: { takes: "true or false", means: "Whether a box is drawn behind it." },
  [ESheetProperty.BOX_COLOR]: { takes: "#RRGGBBAA or a name", means: "The color of the box." },
  [ESheetProperty.SHADOW]: { takes: "a number", means: "How far the shadow of its letters falls, in units. It is not drawn where there is an outline." },
  [ESheetProperty.OUTLINE]: { takes: "a number", means: "How thick the outline of its letters is, in units. It is drawn in place of the shadow." },
  [ESheetProperty.BACKGROUND_COLOR]: { takes: "#RRGGBBAA or a name", means: "The color of the shadow and of the outline, and what a model preview is drawn on. The box has a color of its own." },
  [ESheetProperty.FONT]: { takes: "0 to 5", means: "0 to 3 draw text, 4 makes it a sprite and 5 a model preview." },
  [ESheetProperty.PROPORTIONAL]: { takes: "true or false", means: "Whether each letter is as wide as it is. The properties ask it turned around, as even letter widths." },
  [ESheetProperty.SELECTABLE]: { takes: "true or false", means: "Whether a player can click it." },
  [ESheetProperty.PREVIEW_MODEL]: { takes: "a model number", means: "The model a preview shows, such as 411 for the Infernus." },
  [ESheetProperty.PREVIEW_ROTATION]: { takes: "x y z", means: "How the model is turned, in degrees." },
  [ESheetProperty.PREVIEW_ZOOM]: { takes: "a number", means: "How far the model is from the camera. A smaller number is closer." },
  [ESheetProperty.PREVIEW_VEHICLE_COLORS]: { takes: "two color numbers", means: "The two colors of a vehicle, by the numbers the game gives them. -1 leaves one as it comes." },
  [ESheetProperty.ORIGIN]: { takes: "x y", means: "Where the 0 0 of the group is. Everything in the group is placed from it." },
};

/**
 * @description
 * What each word that starts with an at sign does, in a line
 */
export const SHEET_WORD_HINTS: Readonly<Record<TSheetAtWord, ISheetHint>> = {
  [ESheetAtWord.GROUP]: { takes: "a name, if any, and a block", means: "Holds TextDraws together: they are placed from its origin, and share whatever else is written in it." },
  [ESheetAtWord.NAME]: { takes: "\"text\"", means: "What the document is called." },
};
