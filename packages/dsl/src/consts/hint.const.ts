import type { TSheetProperty } from "../enums/index.ts";

import { ESheetProperty } from "../enums/index.ts";



/**
 * @description
 * Names a property is known by elsewhere, each with the property it is here.
 * They are what is left of the name of a native once its prefix is gone, and what CSS calls the same thing.
 * A name is looked up in lower case with hyphens, as toPropertyName gives it.
 */
export const PROPERTY_ALIASES: Readonly<Record<string, TSheetProperty>> = {
  "align": ESheetProperty.ALIGNMENT,
  "text-align": ESheetProperty.ALIGNMENT,
  "content": ESheetProperty.TEXT,
  "string": ESheetProperty.TEXT,
  "pos": ESheetProperty.POSITION,
  "preview-rot": ESheetProperty.PREVIEW_ROTATION,
  "preview-veh-col": ESheetProperty.PREVIEW_VEHICLE_COLORS,
  "preview-colors": ESheetProperty.PREVIEW_VEHICLE_COLORS,
  "preview-vehicle-color": ESheetProperty.PREVIEW_VEHICLE_COLORS,
};

/**
 * @description
 * Properties of CSS that a sheet has nothing of the same name for, each with what to write in its place.
 * See "Messages that teach" in docs/dsl.md.
 */
export const PROPERTY_HINTS: Readonly<Record<string, string>> = {
  "width": "A TextDraw has no width. Its size is its text-size, and what the two numbers of that mean depends on the alignment and the font.",
  "height": "A TextDraw has no height. Its size is its text-size, and what the two numbers of that mean depends on the alignment and the font.",
  "left": "Where a TextDraw stands is its position, which takes the x and the y together.",
  "top": "Where a TextDraw stands is its position, which takes the x and the y together.",
  "x": "Where a TextDraw stands is its position, which takes the x and the y together.",
  "y": "Where a TextDraw stands is its position, which takes the x and the y together.",
  "font-size": "The size of the letters is letter-size, which is two scales.",
  "font-family": "The font is font, a number from 0 to 5.",
  "background": "A box is turned on with use-box and colored with box-color. background-color is the color of the shadow and the outline.",
  "box": "A box is turned on with use-box and colored with box-color.",
  "text-shadow": "A shadow is shadow, which is its size, and its color is background-color.",
  "opacity": "How opaque a color is is its last two digits, as in #RRGGBBAA.",
  "z-index": "What is drawn over what is the order of the rules.",
  "padding": "The game has no padding.",
  "margin": "The game has no margin.",
  "border": "The game has no border. An outline is outline, which goes around the letters.",
};

/**
 * @description
 * Functions of CSS, each with what a sheet writes in its place.
 * A sheet has no functions.
 */
export const FUNCTION_HINTS: Readonly<Record<string, string>> = {
  rgb: "A color is written #RRGGBB or #RRGGBBAA.",
  rgba: "A color is written #RRGGBBAA, with its alpha from 00 to FF.",
  hsl: "A color is written #RRGGBB or #RRGGBBAA.",
  hsla: "A color is written #RRGGBBAA, with its alpha from 00 to FF.",
  calc: "Arithmetic is written in parentheses alone, as in (150 + 18).",
  var: "A named value is written $name.",
};

/**
 * @description
 * At-words of CSS and of its preprocessors, without their at sign, each with what a sheet has in its place
 */
export const AT_WORD_HINTS: Readonly<Record<string, string>> = {
  "media": "A sheet has no media queries: the canvas is 640 by 448 on every screen.",
  "import": "A sheet does not read other files: one text is one document.",
  "mixin": "A sheet has no mixins. The rules of a group share what the group declares.",
  "include": "A sheet has no mixins. The rules of a group share what the group declares.",
  "apply": "A sheet has no mixins. The rules of a group share what the group declares.",
  "extend": "A sheet has no mixins. The rules of a group share what the group declares.",
  "document": "The document is named with @name.",
  "title": "The document is named with @name.",
  "font-face": "The game has six fonts, and font takes the number of one.",
};
