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
  [ESheetProperty.PART]: { takes: "\"text\"", means: "Which part of the prefab it is, in a copy of one. The editor writes it, and goes by it when the prefab changes." },
  [ESheetProperty.OWN]: { takes: "\"names of properties\"", means: "What of it was changed here and does not follow the prefab. Take a name out and it follows again." },
  [ESheetProperty.PREFAB]: { takes: "\"name\" \"id\"", means: "The prefab this group is a copy of. The editor writes it. Without this line it is a plain group." },
  [ESheetProperty.PREFAB_VERSION]: { takes: "a number", means: "The version of the prefab the copy is as: when it was made." },
  [ESheetProperty.PREFAB_PLACE]: { takes: "x y", means: "Where the corner of the prefab is on this screen." },
  [ESheetProperty.PREFAB_SCALE]: { takes: "x y", means: "How many times as large as the prefab the copy is." },
  [ESheetProperty.PREFAB_WITHOUT]: { takes: "\"parts\"", means: "The parts of the prefab that were taken out of this copy." },
  [ESheetProperty.PREFAB_ARRANGED]: { takes: "true or false", means: "Whether what is in the copy was put in another order than the prefab has. It stays so then." },
  [ESheetProperty.PREFAB_SETTINGS]: { takes: "\"setting\" value, and so on", means: "What this copy has of its own for the settings of the prefab, each by its id. It is laid out anew with that." },
  [ESheetProperty.PIECE]: { takes: "a kind and a version", means: "What it is of what comes ready-made: panel, button, frame, gradient, bar, radial or window. The editor writes it. Without this line it is a plain group." },
  [ESheetProperty.PIECE_PLACE]: { takes: "x y width height", means: "Where its frame starts, and how large it is. Everything in it is laid out anew by that." },
  [ESheetProperty.PIECE_SCREEN]: { takes: "width height", means: "The screen it is made for, in pixels. Its corners are round there, and its lines as thick on every side." },
  [ESheetProperty.PIECE_SETTINGS]: { takes: "\"setting\" value, and so on", means: "What it is set to: its colors, its text, its corner. Everything in it is laid out anew by that." },
  [ESheetProperty.PIECE_WITHOUT]: { takes: "\"parts\"", means: "The parts that were taken out of it." },
  [ESheetProperty.PIECE_ARRANGED]: { takes: "true or false", means: "Whether what is in it was put in another order than it comes in. It stays so then." },
};

/**
 * @description
 * What each word that starts with an at sign does, in a line
 */
export const SHEET_WORD_HINTS: Readonly<Record<TSheetAtWord, ISheetHint>> = {
  [ESheetAtWord.GROUP]: { takes: "a name, if any, and a block", means: "Holds TextDraws together: they are placed from its origin, and share whatever else is written in it." },
  [ESheetAtWord.NAME]: { takes: "\"text\"", means: "What the document is called." },
  [ESheetAtWord.PALETTE]: { takes: "a name and a block", means: "Holds colors under their names, a line for each. What has one of them, as in color: $gold;, changes with it." },
  [ESheetAtWord.SETTINGS]: { takes: "a block", means: "What each copy of this prefab can have its own of, a line for each. What has one of them, as in color: $accent;, has its value." },
};
