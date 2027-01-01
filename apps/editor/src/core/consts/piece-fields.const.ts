import type { TPieceKind, TPieceSetting, TPieceValue } from "@satd/model";

import type { IPieceField } from "../types/piece-field.type.ts";

import { EPieceDirection, EPieceKind, EPieceSetting, EPieceText, PIECE_SETTINGS, SMOOTH_DOTS } from "@satd/model";



/**
 * @description
 * What each setting is called, with the letter a number stands behind, what it is, and what else people call it
 */
const SETTINGS: Readonly<Record<TPieceSetting, Partial<Omit<IPieceField, "setting">> & Pick<IPieceField, "title">>> = {
  [EPieceSetting.BACKGROUND]: { title: "Background", words: "color, back, empty, unlit" },
  [EPieceSetting.BAR_COLOR]: { title: "Bar color", words: "header, title bar" },
  [EPieceSetting.BAR_HEIGHT]: { title: "Bar height", label: "H", words: "header, title bar" },
  [EPieceSetting.BORDER]: { title: "Border", label: "T", hint: "How thick the edge is around what is full, the same on every side", words: "outline, thickness, padding" },
  [EPieceSetting.COLOR]: { title: "Color", words: "fill, paint" },
  [EPieceSetting.CORNER]: { title: "Corner", label: "R", hint: "How high the round corners are. One larger than fits is drawn as large as fits.", words: "radius, rounded, round corners" },
  [EPieceSetting.DIRECTION]: { title: "Direction", words: "across, down, up, horizontal, vertical" },
  [EPieceSetting.DOTS]: { title: "Dots", words: "steps, smooth, ring, segments" },
  [EPieceSetting.FROM]: { title: "From", words: "color, first, start" },
  [EPieceSetting.FULL]: { title: "Full", label: "%", words: "percent, progress, value, health" },
  [EPieceSetting.MIDDLE]: { title: "Middle", words: "color, disc, inside" },
  [EPieceSetting.STEPS]: { title: "Steps", label: "N", hint: "How many strips it is made of, each a TextDraw", words: "strips, smoothness" },
  [EPieceSetting.TEXT]: { title: "Text", action: "Edit text", words: "label, caption, words" },
  [EPieceSetting.TEXT_COLOR]: { title: "Text color", words: "label, letters" },
  [EPieceSetting.TEXT_KIND]: { title: "Text", words: "percent, own, none, label" },
  [EPieceSetting.THICKNESS]: { title: "Thickness", label: "T", words: "line, width, border" },
  [EPieceSetting.TO]: { title: "To", words: "color, last, end" },
};

/**
 * @description
 * What is called something else on one kind
 */
const OWN_SETTINGS: Readonly<Partial<Record<TPieceKind, Partial<Record<TPieceSetting, Partial<Omit<IPieceField, "setting">>>>>>> = {
  [EPieceKind.WINDOW]: {
    [EPieceSetting.TEXT]: { title: "Title", action: "Edit title", words: "text, header, caption" },
    [EPieceSetting.TEXT_COLOR]: { title: "Title color", words: "text color, letters" },
  },
  [EPieceKind.RADIAL]: {
    // It stands right under the choice that is called Text.
    [EPieceSetting.TEXT]: { title: "Own text" },
    [EPieceSetting.THICKNESS]: { hint: "How thick the ring is. Its dots are no larger than leaves a gap between them." },
  },
};

/**
 * @description
 * List the settings of a kind with what is said of each
 *
 * @param kind - What it is
 * @returns The settings, in the order they are offered
 */
function toFields(kind: TPieceKind): ReadonlyArray<IPieceField> {
  return PIECE_SETTINGS[kind].map((setting) => {
    const said = { ...SETTINGS[setting.key], ...OWN_SETTINGS[kind]?.[setting.key] };

    return { label: "", hint: "", words: "", action: `Change ${said.title.toLowerCase()}`, ...said, setting };
  });
}

/**
 * @description
 * The settings of each kind that comes ready-made
 */
export const PIECE_FIELDS: Readonly<Record<TPieceKind, ReadonlyArray<IPieceField>>> = {
  [EPieceKind.PANEL]: toFields(EPieceKind.PANEL),
  [EPieceKind.BUTTON]: toFields(EPieceKind.BUTTON),
  [EPieceKind.FRAME]: toFields(EPieceKind.FRAME),
  [EPieceKind.GRADIENT]: toFields(EPieceKind.GRADIENT),
  [EPieceKind.BAR]: toFields(EPieceKind.BAR),
  [EPieceKind.RADIAL]: toFields(EPieceKind.RADIAL),
  [EPieceKind.WINDOW]: toFields(EPieceKind.WINDOW),
};

/**
 * @description
 * What each value is called that a setting has a few of
 */
export const PIECE_CHOICE_TITLES: ReadonlyMap<TPieceValue, string> = new Map<TPieceValue, string>([
  [EPieceDirection.ACROSS, "Across"],
  [EPieceDirection.DOWN, "Down"],
  [EPieceDirection.UP, "Up"],
  [EPieceText.PERCENT, "Percent"],
  [EPieceText.OWN, "Own"],
  [EPieceText.NONE, "None"],
  [SMOOTH_DOTS, "Smooth"],
]);
