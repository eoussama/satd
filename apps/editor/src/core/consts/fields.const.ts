import type { TAlignment, TFont } from "@satd/model";

import type { TColorRole } from "../enums/color-role.enum.ts";
import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IColorField, IField, TToggleField } from "../types/property.type.ts";

import { t } from "@satd/language";
import { EColorField, EFont, isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { EColorRole } from "../enums/color-role.enum.ts";
import { EProperty } from "../enums/property.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { alignText } from "../properties/alignment.helper.ts";



/**
 * @description
 * What each font is called, by the names open.mp gives the four that draw text (docs/scripting.md)
 */
export const FONT_TITLES: Readonly<Record<TFont, string>> = {
  [EFont.GOTHIC]: "Beckett Regular",
  [EFont.SUBTITLES]: "Aharoni Bold",
  [EFont.MENU]: "Bank Gothic",
  [EFont.PRICEDOWN]: "Pricedown",
  [EFont.SPRITE]: t("common.sprite"),
  [EFont.PREVIEW]: t("common.modelPreview"),
};

/**
 * @description
 * The colors of a TextDraw the panel edits
 */
export const COLOR_FIELDS = {
  color: {
    key: EColorField.COLOR,
    property: EProperty.COLOR,
    title: t("common.color"),
    action: t("fields.changeColor"),
    read: textdraw => textdraw.color,
    write: (textdraw, color) => ({ ...textdraw, color }),
  },
  boxColor: {
    key: EColorField.BOX_COLOR,
    property: EProperty.BOX_COLOR,
    title: t("common.boxColor"),
    action: t("common.changeBoxColor"),
    read: textdraw => textdraw.boxColor,
    write: (textdraw, boxColor) => ({ ...textdraw, boxColor }),
  },
  backgroundColor: {
    key: EColorField.BACKGROUND_COLOR,
    property: EProperty.BACKGROUND_COLOR,
    title: t("common.backgroundColor"),
    action: t("fields.changeBackgroundColor"),
    read: textdraw => textdraw.backgroundColor,
    write: (textdraw, backgroundColor) => ({ ...textdraw, backgroundColor }),
  },
} as const satisfies Record<string, IColorField>;

/**
 * @description
 * The colors of a TextDraw that are another thing for each kind, as the panel edits them in the section of that kind:
 * the text color is the color of a text and the tint of a picture, and the background color is that of an outline and a shadow,
 * and what a model stands before
 */
export const KIND_COLOR_FIELDS = {
  text: {
    ...COLOR_FIELDS.color,
    isOf: textdraw => isTextFont(textdraw.font),
  },
  sprite: {
    ...COLOR_FIELDS.color,
    isOf: textdraw => isSpriteFont(textdraw.font),
    title: t("common.tint"),
    action: t("fields.changeTint"),
  },
  model: {
    ...COLOR_FIELDS.color,
    isOf: textdraw => isPreviewFont(textdraw.font),
    title: t("fields.tintOfTheModel"),
    action: t("fields.changeTint"),
  },
  edge: {
    ...COLOR_FIELDS.backgroundColor,
    isOf: textdraw => isTextFont(textdraw.font),
  },
  behind: {
    ...COLOR_FIELDS.backgroundColor,
    isOf: textdraw => isPreviewFont(textdraw.font),
    title: t("fields.colorBehindTheModel"),
  },
} as const satisfies Record<string, IColorField>;

/**
 * @description
 * The main color of each kind of TextDraw, which is the one a color is given to that is taken for what is selected
 */
export const MAIN_COLOR_FIELDS: Readonly<Record<TTextDrawKind, IColorField>> = {
  [ETextDrawKind.TEXT]: KIND_COLOR_FIELDS.text,
  [ETextDrawKind.BOX]: COLOR_FIELDS.boxColor,
  [ETextDrawKind.SPRITE]: KIND_COLOR_FIELDS.sprite,
  [ETextDrawKind.PREVIEW]: KIND_COLOR_FIELDS.model,
};

/**
 * @description
 * What each color is to a TextDraw, for what says what it is taken for
 */
export const COLOR_ROLES: ReadonlyMap<IColorField, TColorRole> = new Map<IColorField, TColorRole>([
  [KIND_COLOR_FIELDS.text, EColorRole.TEXT],
  [COLOR_FIELDS.boxColor, EColorRole.BOX],
  [KIND_COLOR_FIELDS.sprite, EColorRole.TINT],
  [KIND_COLOR_FIELDS.model, EColorRole.TINT],
  [KIND_COLOR_FIELDS.edge, EColorRole.BACKGROUND],
  [KIND_COLOR_FIELDS.behind, EColorRole.BACKGROUND],
]);

/**
 * @description
 * What of a TextDraw is on or off, as the game has it and calls it. The panel asks two of them in other words, with the fields below.
 */
export const TOGGLE_FIELDS = {
  useBox: {
    property: EProperty.USE_BOX,
    title: t("fields.useBox"),
    action: t("fields.toggleBox"),
    read: textdraw => textdraw.useBox,
    write: (textdraw, useBox) => ({ ...textdraw, useBox }),
  },
  proportional: {
    property: EProperty.PROPORTIONAL,
    title: t("fields.proportional"),
    action: t("fields.toggleProportional"),
    read: textdraw => textdraw.proportional,
    write: (textdraw, proportional) => ({ ...textdraw, proportional }),
  },
  selectable: {
    property: EProperty.SELECTABLE,
    title: t("fields.selectable"),
    action: t("fields.toggleSelectable"),
    read: textdraw => textdraw.selectable,
    write: (textdraw, selectable) => ({ ...textdraw, selectable }),
  },
} as const satisfies Record<string, TToggleField>;

/**
 * @description
 * Whether players can click it, as the panel edits it: what the game calls selectable
 */
export const CLICK_FIELD: TToggleField = {
  ...TOGGLE_FIELDS.selectable,
  title: t("common.playersCanClickIt"),
  action: t("fields.toggleClicking"),
};

/**
 * @description
 * Whether every letter takes the same width, as the panel edits it. The game has it turned around, as `proportional`:
 * that is on where each letter takes its own width, and what is on here is off there. This is the one place that turns it.
 */
export const EVEN_WIDTHS_FIELD: TToggleField = {
  property: EProperty.PROPORTIONAL,
  title: t("fields.evenLetterWidths"),
  action: t("fields.toggleEvenLetterWidths"),
  read: textdraw => !textdraw.proportional,
  write: (textdraw, even) => ({ ...textdraw, proportional: !even }),
};

/**
 * @description
 * What a text says, as the panel edits it. While nothing but sprites is selected it is the texture they name, which is their text.
 */
export const TEXT_FIELD: IField<string> = {
  property: EProperty.TEXT,
  isOf: textdraw => isTextFont(textdraw.font),
  title: t("common.text"),
  action: t("common.editText"),
  read: textdraw => textdraw.text,
  write: (textdraw, text) => ({ ...textdraw, text }),
};

/**
 * @description
 * The texture a sprite names with its text, as the panel edits it beside what the texts selected with it say
 */
export const TEXTURE_FIELD: IField<string> = {
  ...TEXT_FIELD,
  isOf: textdraw => isSpriteFont(textdraw.font),
  title: t("fields.pictureTexture"),
  action: t("common.changeSprite"),
};

/**
 * @description
 * The font of a TextDraw, as the panel edits it
 */
export const FONT_FIELD: IField<TFont> = {
  property: EProperty.FONT,
  title: t("common.font"),
  action: t("fields.changeFont"),
  read: textdraw => textdraw.font,
  write: (textdraw, font) => ({ ...textdraw, font }),
};

/**
 * @description
 * The alignment of a TextDraw, as the panel edits it: the text goes to the other side of where it is, and its box and its click area stay
 */
export const ALIGNMENT_FIELD: IField<TAlignment> = {
  property: EProperty.ALIGNMENT,
  title: t("common.alignment"),
  action: t("common.align"),
  read: textdraw => textdraw.alignment,
  write: alignText,
};
