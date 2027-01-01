import type { IPreview, ITextDraw, IVector2, IVector3, TNamedColors, TSettingLinks, TTextDrawInit } from "../types/index.ts";

import { DEFAULT_TEXTDRAW } from "../consts/index.ts";
import { EColorField, ESettingField } from "../enums/index.ts";
import { toFloat32 } from "./float.helper.ts";
import { isTextSizePlace } from "./font.helper.ts";



/**
 * @description
 * Bring a pair of numbers to the 32-bit floats the game holds them as
 *
 * @param vector - The pair
 * @returns A pair of its own, each number the float32 nearest to what it was
 */
function toFloatVector2(vector: IVector2): IVector2 {
  return { x: toFloat32(vector.x), y: toFloat32(vector.y) };
}

/**
 * @description
 * Bring three numbers to the 32-bit floats the game holds them as
 *
 * @param vector - The three numbers
 * @returns Three numbers of their own, each the float32 nearest to what it was
 */
function toFloatVector3(vector: IVector3): IVector3 {
  return { x: toFloat32(vector.x), y: toFloat32(vector.y), z: toFloat32(vector.z) };
}

/**
 * @description
 * Give a whole number or a color as a TextDraw holds it: a zero comes back without a sign.
 * Every other number comes back as it is given, one the game cannot hold and one that is not finite included.
 * Neither a saved document nor a sheet nor Pawn code tells the two zeros apart, so a TextDraw holds the one they write.
 *
 * @param value - The number
 * @returns The number, which is never the zero that has a sign
 */
function toHeldNumber(value: number): number {
  // Adding zero turns the zero that has a sign into the one that has none.
  return value + 0;
}

/**
 * @description
 * Fill what a model preview is not given from the defaults.
 * Its rotation and its zoom are brought to 32-bit floats. Its model and its vehicle colors are left as they are given,
 * but for a zero, which is held without a sign.
 *
 * @param init - The parts of the preview that differ from the defaults
 * @returns The whole preview
 */
function createPreview(init: Partial<IPreview> = {}): IPreview {
  const { preview } = DEFAULT_TEXTDRAW;
  const [primary, secondary] = init.vehicleColors ?? preview.vehicleColors;

  return {
    model: toHeldNumber(init.model ?? preview.model),
    rotation: toFloatVector3(init.rotation ?? preview.rotation),
    zoom: toFloat32(init.zoom ?? preview.zoom),
    vehicleColors: [toHeldNumber(primary), toHeldNumber(secondary)],
  };
}

/**
 * @description
 * Take which colors of a TextDraw follow one of a palette, each as a value of its own
 *
 * @param init - What each follows
 * @returns The same, or undefined where all of them are free
 */
function createNamed(init: TNamedColors = {}): TNamedColors | undefined {
  const links = Object.values(EColorField).flatMap((field) => {
    const named = init[field];

    return named === undefined ? [] : [[field, { ...named }] as const];
  });

  return links.length === 0 ? undefined : Object.fromEntries(links);
}

/**
 * @description
 * Take which settings of a prefab a TextDraw takes, as a value of its own
 *
 * @param init - The setting each of its fields takes
 * @returns The same, or undefined where none takes any
 */
function createSettingLinks(init: TSettingLinks = {}): TSettingLinks | undefined {
  const links = Object.values(ESettingField).flatMap(field => init[field] === undefined ? [] : [[field, init[field]] as const]);

  return links.length === 0 ? undefined : Object.fromEntries(links);
}

/**
 * @description
 * Create a TextDraw, filling whatever it is not given from the defaults.
 * The TextDraw shares nothing with what it is created from, so changing one later leaves the other alone.
 * The game holds a position, a letter size, a text size, a rotation and a zoom as 32-bit floats.
 * Each is brought to the float32 nearest to what is given, so the TextDraw holds what a script hands the game:
 * a letter size given as 0.48 is 0.47999998927116394, as it is when it is read from code.
 * A number that is too large for a float32 becomes one that is not finite, which validateTextDraw tells of.
 * The whole numbers are left as they are given: the shadow, the outline, the model and the vehicle colors of
 * a model preview, and the three colors. The game holds each in fewer bits, and one that does not fit is not
 * brought in here, where a mistake would go unseen: validateTextDraw tells of it.
 * No number is held as a zero with a sign, a float or a whole one: a saved document, a sheet and Pawn code all
 * write that zero as 0, so a TextDraw that kept the sign would not read back as it was written.
 * This is the one place a TextDraw's numbers are brought to what it holds, and parseDocument reads through it.
 * Which palette a color follows is taken as it is given: whoever puts the TextDraw into a document brings the two together, as settleColors does.
 *
 * @param init - The id and name of the TextDraw, and whatever differs from the defaults
 * @returns The whole TextDraw
 */
export function createTextDraw(init: TTextDrawInit): ITextDraw {
  const named = createNamed(init.named);
  const settings = createSettingLinks(init.settings);

  return {
    id: init.id,
    name: init.name,
    group: init.group ?? DEFAULT_TEXTDRAW.group,
    ...init.part === undefined ? null : { part: init.part, ...(init.own ?? []).length === 0 ? null : { own: [...init.own ?? []] } },
    scope: init.scope ?? DEFAULT_TEXTDRAW.scope,
    text: init.text ?? DEFAULT_TEXTDRAW.text,
    position: toFloatVector2(init.position ?? DEFAULT_TEXTDRAW.position),
    letterSize: toFloatVector2(init.letterSize ?? DEFAULT_TEXTDRAW.letterSize),
    textSize: toFloatVector2(init.textSize ?? DEFAULT_TEXTDRAW.textSize),
    alignment: init.alignment ?? DEFAULT_TEXTDRAW.alignment,
    color: toHeldNumber(init.color ?? DEFAULT_TEXTDRAW.color),
    useBox: init.useBox ?? DEFAULT_TEXTDRAW.useBox,
    boxColor: toHeldNumber(init.boxColor ?? DEFAULT_TEXTDRAW.boxColor),
    shadow: toHeldNumber(init.shadow ?? DEFAULT_TEXTDRAW.shadow),
    outline: toHeldNumber(init.outline ?? DEFAULT_TEXTDRAW.outline),
    backgroundColor: toHeldNumber(init.backgroundColor ?? DEFAULT_TEXTDRAW.backgroundColor),
    font: init.font ?? DEFAULT_TEXTDRAW.font,
    proportional: init.proportional ?? DEFAULT_TEXTDRAW.proportional,
    selectable: init.selectable ?? DEFAULT_TEXTDRAW.selectable,
    preview: createPreview(init.preview),
    ...named === undefined ? null : { named },
    ...settings === undefined ? null : { settings },
  };
}

/**
 * @description
 * Move a TextDraw across the canvas, keeping what it looks like.
 * Its position moves, and with it the x of the text size of text aligned to the left or to the right:
 * that x is a place on the canvas and not a size (docs/rendering/layout.md), where lines wrap and the box ends,
 * so text moved without it would wrap elsewhere and its box would stretch.
 * An x that is still the one the game starts a TextDraw with stays: it is an edge nobody set, far beyond any screen,
 * and moving it would only make a script set what it never had to.
 * What it moves to is kept in the 32 bits the game holds a number in, as the model keeps every number of a TextDraw.
 *
 * @param textdraw - The TextDraw to move
 * @param offset - How far to move it on each axis, in canvas units
 * @returns The TextDraw at its new position
 */
export function moveTextDraw(textdraw: ITextDraw, offset: IVector2): ITextDraw {
  const { position, textSize, font, alignment } = textdraw;
  const anchored = isTextSizePlace(font, alignment) && textSize.x !== DEFAULT_TEXTDRAW.textSize.x;

  return {
    ...textdraw,
    position: { x: toFloat32(position.x + offset.x), y: toFloat32(position.y + offset.y) },
    textSize: anchored ? { x: toFloat32(textSize.x + offset.x), y: textSize.y } : textSize,
  };
}
