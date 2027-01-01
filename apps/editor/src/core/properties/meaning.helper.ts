import type { ITextDraw } from "@satd/model";

import type { TEdge } from "../enums/edge.enum.ts";
import type { ITextSizeMeaning } from "../types/property.type.ts";
import type { TShared } from "./mixed.helper.ts";

import { getLanguage, joinParts, t } from "@satd/language";
import { EAlignment, isTextFont } from "@satd/model";
import { EEdge } from "../enums/edge.enum.ts";
import { getShared, isMixed, MIXED } from "./mixed.helper.ts";



/**
 * @description
 * The height of the area a click lands on, which is all some values of the text size are
 */
const CLICK_HEIGHT = { label: t("properties.meaning.clickHeight"), hint: t("properties.howTallTheAreaAClickLands") } as const;

/**
 * @description
 * What the text size means for a sprite and for a model preview: a plain width and height
 */
const PICTURE: ITextSizeMeaning = {
  x: { label: t("properties.meaning.width"), hint: t("properties.howWideThePictureIsFromIts") },
  y: { label: t("properties.meaning.height"), hint: t("properties.howTallThePictureIsFromIts") },
};

/**
 * @description
 * What the text size means for text, by its alignment (docs/rendering/layout.md, "The three meanings of the text size")
 */
const TEXT: Readonly<Record<ITextDraw["alignment"], ITextSizeMeaning>> = {
  [EAlignment.LEFT]: {
    x: { label: t("properties.meaning.rightEdge"), hint: t("properties.whereLinesWrapAndTheBoxEnds") },
    y: CLICK_HEIGHT,
  },
  [EAlignment.CENTER]: {
    x: CLICK_HEIGHT,
    y: { label: t("properties.meaning.width"), hint: t("properties.howWideALineMayBeAnd") },
  },
  [EAlignment.RIGHT]: {
    x: { label: t("properties.meaning.clickEdge"), hint: t("properties.aClickLandsAsFarToThe") },
    y: CLICK_HEIGHT,
  },
};

/**
 * @description
 * What stands for the text size of TextDraws it means different things for
 */
const UNLIKE: ITextSizeMeaning = {
  x: { label: "X", hint: t("properties.itMeansSomethingElseForEachOf") },
  y: { label: "Y", hint: t("properties.itMeansSomethingElseForEachOf") },
};

/**
 * @description
 * Tell what the two values of the text size mean for a TextDraw. TextDrawTextSize means something else for each alignment
 * of text, and something else again for a sprite or a model preview: a right edge, a width, or a width and a height.
 *
 * @param textdraw - The TextDraw
 * @returns What its text size's x and y are, each with what the game does with it
 */
export function getTextSizeMeaning(textdraw: ITextDraw): ITextSizeMeaning {
  return isTextFont(textdraw.font) ? TEXT[textdraw.alignment] : PICTURE;
}

/**
 * @description
 * Name a field by the words of its row and by what it is called otherwise, so that whoever goes by the words beside it finds it, and a scripter too
 *
 * @param label - What its row is called
 * @param title - What the field is called
 * @returns The name, such as "Letters, letter size X"
 */
export function nameField(label: string, title: string): string {
  return joinParts([label, `${title.charAt(0).toLocaleLowerCase(getLanguage())}${title.slice(1)}`]);
}

/**
 * @description
 * Name a value of the text size by what it means and by what a script calls it, so that whoever goes by the words beside its field finds it, and a scripter too
 *
 * @param label - What the value means, as its row says it
 * @param axis - Which of the two values it is
 * @returns The name, such as "Right edge, text size X"
 */
export function nameTextSize(label: string, axis: "X" | "Y"): string {
  return label === axis ? t("properties.meaning.textSizeAxis", { axis }) : t("properties.labelTextSizeAxis", { label, axis });
}

/**
 * @description
 * Tell what the text size means for several TextDraws: what it means for each when it means the same for all,
 * and that it does not otherwise, under the plain names of its two values
 *
 * @param textdraws - The TextDraws, at least one
 * @returns What their text size's x and y are
 */
export function getSharedTextSizeMeaning(textdraws: ReadonlyArray<ITextDraw>): ITextSizeMeaning {
  const meaning = getShared(textdraws, getTextSizeMeaning);

  return isMixed(meaning) ? UNLIKE : meaning;
}

/**
 * @description
 * Tell what the game draws behind the letters of a text: an outline when the outline is not 0, a shadow when only
 * the shadow is not, and neither when both are 0. It never draws both (docs/rendering/outline-shadow.md).
 *
 * @param textdraw - The TextDraw
 * @returns Which of the two is in effect, or that neither is
 */
export function getEdge(textdraw: ITextDraw): TEdge {
  if (textdraw.outline !== 0) {
    return EEdge.OUTLINE;
  }

  return textdraw.shadow === 0 ? EEdge.NONE : EEdge.SHADOW;
}

/**
 * @description
 * Say in a sentence which of the outline and the shadow is in effect for several TextDraws
 *
 * @param textdraws - The TextDraws, at least one
 * @returns The sentence
 */
export function describeEdge(textdraws: ReadonlyArray<ITextDraw>): string {
  const edge: TShared<TEdge> = textdraws.length === 0 ? MIXED : getShared(textdraws, getEdge);
  const sentences: Record<TEdge, string> = {
    [EEdge.OUTLINE]: t("properties.theOutlineIsInEffectTheGame"),
    [EEdge.SHADOW]: t("properties.theShadowIsInEffect"),
    [EEdge.NONE]: t("properties.neitherIsInEffectBothAre0"),
  };

  return isMixed(edge) ? t("properties.whichIsInEffectDiffersAmongThe") : sentences[edge];
}
