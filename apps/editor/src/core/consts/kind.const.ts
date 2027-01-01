import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IKindInfo } from "../types/kind.type.ts";

import { t } from "@satd/language";
import { EFont } from "@satd/model";
import { EModelView } from "../enums/model-view.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { VIEWS } from "./model-view.const.ts";



/**
 * @description
 * The color that leaves a sprite or a model preview as it is: the game tints both by the text color,
 * and the color a TextDraw starts with dims them (docs/rendering/properties.md)
 */
const UNTINTED = 0xFFFFFFFF;

/**
 * @description
 * The kinds of TextDraw the editor creates, each with what one starts as.
 *
 * - Text shows a word, so that there is something of it to see and to pick. The model's own text is an underscore, a blank.
 * - A box is text of one underscore with its box on, which is how a script draws a plain rectangle (docs/rendering/box.md).
 *   It is 120 units wide, from its x to the x of its text size, and 45 tall, one line at a letter size of 5.
 *   Its letters have no width, as scripts write it, and the y of its text size is the height a click would have.
 * - A sprite needs a text that names a texture as library:texture. It starts with one of the HUD's, which the game always has loaded.
 * - A model preview is font 5 with a size. It shows a car from three quarters, in two colors: model 0, which the game starts one
 *   with, is the player, whom the game puts together from clothes and the editor cannot show.
 */
export const KINDS: Readonly<Record<TTextDrawKind, IKindInfo>> = {
  [ETextDrawKind.TEXT]: {
    title: t("common.text"),
    init: { text: "TextDraw" },
  },
  [ETextDrawKind.BOX]: {
    title: t("common.box"),
    init: { text: "_", useBox: true, letterSize: { x: 0, y: 5 }, textSize: { x: 120, y: 45 } },
  },
  [ETextDrawKind.SPRITE]: {
    title: t("common.sprite"),
    init: { font: EFont.SPRITE, text: "hud:radardisc", textSize: { x: 64, y: 64 }, color: UNTINTED },
  },
  [ETextDrawKind.PREVIEW]: {
    title: t("common.modelPreview"),
    init: { font: EFont.PREVIEW, textSize: { x: 64, y: 64 }, color: UNTINTED, preview: { model: 411, rotation: VIEWS[EModelView.QUARTER], vehicleColors: [3, 1] } },
  },
};
