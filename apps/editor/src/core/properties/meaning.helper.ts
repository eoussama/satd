import type { ITextDraw } from "@satd/model";

import type { TEdge } from "../enums/edge.enum.ts";
import type { ITextSizeMeaning } from "../types/property.type.ts";
import type { TShared } from "./mixed.helper.ts";

import { EAlignment, isTextFont } from "@satd/model";
import { EEdge } from "../enums/edge.enum.ts";
import { getShared, isMixed, MIXED } from "./mixed.helper.ts";



/**
 * @description
 * The height of the area a click lands on, which is all some values of the text size are
 */
const CLICK_HEIGHT = { label: "Click height", hint: "How tall the area a click lands on is. Nothing else reads it." } as const;

/**
 * @description
 * What the text size means for a sprite and for a model preview: a plain width and height
 */
const PICTURE: ITextSizeMeaning = {
  x: { label: "Width", hint: "How wide the picture is, from its position." },
  y: { label: "Height", hint: "How tall the picture is, from its position." },
};

/**
 * @description
 * What the text size means for text, by its alignment (docs/rendering/layout.md, "The three meanings of the text size")
 */
const TEXT: Readonly<Record<ITextDraw["alignment"], ITextSizeMeaning>> = {
  [EAlignment.LEFT]: {
    x: { label: "Right edge", hint: "Where lines wrap and the box ends, as a place on the canvas and not a width. A click reaches as far." },
    y: CLICK_HEIGHT,
  },
  [EAlignment.CENTER]: {
    x: CLICK_HEIGHT,
    y: { label: "Width", hint: "How wide a line may be, and how wide the box and the area a click lands on are, centered on the position." },
  },
  [EAlignment.RIGHT]: {
    x: { label: "Click edge", hint: "A click lands as far to the left of the position as this is to its right. Nothing else reads it." },
    y: CLICK_HEIGHT,
  },
};

/**
 * @description
 * What stands for the text size of TextDraws it means different things for
 */
const UNLIKE: ITextSizeMeaning = {
  x: { label: "X", hint: "It means something else for each of the selected TextDraws." },
  y: { label: "Y", hint: "It means something else for each of the selected TextDraws." },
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
  return `${label}, ${title.charAt(0).toLowerCase()}${title.slice(1)}`;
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
  return label === axis ? `Text size ${axis}` : `${label}, text size ${axis}`;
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
    [EEdge.OUTLINE]: "The outline is in effect. The game draws one of the two, and the outline comes first.",
    [EEdge.SHADOW]: "The shadow is in effect.",
    [EEdge.NONE]: "Neither is in effect: both are 0.",
  };

  return isMixed(edge) ? "Which is in effect differs among the selected TextDraws." : sentences[edge];
}
