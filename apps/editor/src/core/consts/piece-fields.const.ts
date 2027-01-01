import type { TPieceKind, TPieceSetting, TPieceValue } from "@satd/model";

import type { IPieceField } from "../types/piece-field.type.ts";

import { t } from "@satd/language";
import { EPieceDirection, EPieceKind, EPieceSetting, EPieceText, PIECE_SETTINGS, SMOOTH_DOTS } from "@satd/model";



/**
 * @description
 * What each setting is called, with the letter a number stands behind, what it is, and what else people call it
 */
const SETTINGS: Readonly<Record<TPieceSetting, Partial<Omit<IPieceField, "setting">> & Pick<IPieceField, "title">>> = {
  [EPieceSetting.BACKGROUND]: { title: t("pieceFields.background"), words: t("pieceFields.colorBackEmptyUnlit") },
  [EPieceSetting.BAR_COLOR]: { title: t("pieceFields.barColor"), words: t("pieceFields.headerTitleBar") },
  [EPieceSetting.BAR_HEIGHT]: { title: t("pieceFields.barHeight"), label: "H", words: t("pieceFields.headerTitleBar") },
  [EPieceSetting.BORDER]: { title: t("pieceFields.border"), label: "T", hint: t("pieceFields.howThickTheEdgeIsAroundWhat"), words: t("pieceFields.outlineThicknessPadding") },
  [EPieceSetting.COLOR]: { title: t("pieceFields.color"), words: t("pieceFields.fillPaint") },
  [EPieceSetting.CORNER]: { title: t("pieceFields.corner"), label: "R", hint: t("pieceFields.howHighTheRoundCornersAreOne"), words: t("pieceFields.radiusRoundedRoundCorners") },
  [EPieceSetting.DIRECTION]: { title: t("pieceFields.direction"), words: t("pieceFields.acrossDownUpHorizontalVertical") },
  [EPieceSetting.DOTS]: { title: t("pieceFields.dots"), words: t("pieceFields.stepsSmoothRingSegments") },
  [EPieceSetting.FROM]: { title: t("pieceFields.from"), words: t("pieceFields.colorFirstStart") },
  [EPieceSetting.FULL]: { title: t("pieceFields.full"), label: "%", words: t("pieceFields.percentProgressValueHealth") },
  [EPieceSetting.MIDDLE]: { title: t("pieceFields.middle"), words: t("pieceFields.colorDiscInside") },
  [EPieceSetting.STEPS]: { title: t("pieceFields.steps"), label: "N", hint: t("pieceFields.howManyStripsItIsMadeOf"), words: t("pieceFields.stripsSmoothness") },
  [EPieceSetting.TEXT]: { title: t("pieceFields.text"), action: t("pieceFields.editText"), words: t("pieceFields.labelCaptionWords") },
  [EPieceSetting.TEXT_COLOR]: { title: t("pieceFields.textColor"), words: t("pieceFields.labelLetters") },
  [EPieceSetting.TEXT_KIND]: { title: t("pieceFields.text"), words: t("pieceFields.percentOwnNoneLabel") },
  [EPieceSetting.THICKNESS]: { title: t("pieceFields.thickness"), label: "T", words: t("pieceFields.lineWidthBorder") },
  [EPieceSetting.TO]: { title: t("pieceFields.to"), words: t("pieceFields.colorLastEnd") },
};

/**
 * @description
 * What is called something else on one kind
 */
const OWN_SETTINGS: Readonly<Partial<Record<TPieceKind, Partial<Record<TPieceSetting, Partial<Omit<IPieceField, "setting">>>>>>> = {
  [EPieceKind.WINDOW]: {
    [EPieceSetting.TEXT]: { title: t("pieceFields.title"), action: t("pieceFields.editTitle"), words: t("pieceFields.textHeaderCaption") },
    [EPieceSetting.TEXT_COLOR]: { title: t("pieceFields.titleColor"), words: t("pieceFields.textColorLetters") },
  },
  [EPieceKind.RADIAL]: {
    // It stands right under the choice that is called Text.
    [EPieceSetting.TEXT]: { title: t("pieceFields.ownText") },
    [EPieceSetting.THICKNESS]: { hint: t("pieceFields.howThickTheRingIsItsDots") },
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

    return { label: "", hint: "", words: "", action: t("pieceFields.changeTitle", { title: said.title }), ...said, setting };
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
  [EPieceDirection.ACROSS, t("pieceFields.across")],
  [EPieceDirection.DOWN, t("pieceFields.down")],
  [EPieceDirection.UP, t("pieceFields.up")],
  [EPieceText.PERCENT, t("pieceFields.percent")],
  [EPieceText.OWN, t("pieceFields.own")],
  [EPieceText.NONE, t("pieceFields.none")],
  [SMOOTH_DOTS, t("pieceFields.smooth")],
]);
