import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { TSheetFields, TSheetScalar, TSheetWrittenFields } from "../types/index.ts";

import { DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, toFloat32 } from "@satd/model";

import { SHEET_PROPERTY_SPECS } from "../consts/index.ts";
import { ESheetProperty, ESheetPropertyKind } from "../enums/index.ts";
import { formatSheetOwn, parseSheetOwn } from "./copy.helper.ts";



/**
 * @description
 * Lay a TextDraw out the way a sheet writes one: for each property, the values it has, in the order they are written
 *
 * @param textdraw - The TextDraw
 * @returns The values of every property. What only a group has, such as the origin, has none.
 */
export function getSheetFields(textdraw: ITextDraw): TSheetFields {
  const { letterSize, position, preview, textSize } = textdraw;

  return {
    [ESheetProperty.ID]: [textdraw.id],
    [ESheetProperty.SCOPE]: [textdraw.scope],
    [ESheetProperty.TEXT]: [textdraw.text],
    [ESheetProperty.POSITION]: [position.x, position.y],
    [ESheetProperty.LETTER_SIZE]: [letterSize.x, letterSize.y],
    [ESheetProperty.TEXT_SIZE]: [textSize.x, textSize.y],
    [ESheetProperty.ALIGNMENT]: [textdraw.alignment],
    [ESheetProperty.COLOR]: [textdraw.color],
    [ESheetProperty.USE_BOX]: [textdraw.useBox],
    [ESheetProperty.BOX_COLOR]: [textdraw.boxColor],
    [ESheetProperty.SHADOW]: [textdraw.shadow],
    [ESheetProperty.OUTLINE]: [textdraw.outline],
    [ESheetProperty.BACKGROUND_COLOR]: [textdraw.backgroundColor],
    [ESheetProperty.FONT]: [textdraw.font],
    [ESheetProperty.PROPORTIONAL]: [textdraw.proportional],
    [ESheetProperty.SELECTABLE]: [textdraw.selectable],
    [ESheetProperty.PREVIEW_MODEL]: [preview.model],
    [ESheetProperty.PREVIEW_ROTATION]: [preview.rotation.x, preview.rotation.y, preview.rotation.z],
    [ESheetProperty.PREVIEW_ZOOM]: [preview.zoom],
    [ESheetProperty.PREVIEW_VEHICLE_COLORS]: [...preview.vehicleColors],
    [ESheetProperty.ORIGIN]: [],
    [ESheetProperty.PART]: [textdraw.part ?? false],
    [ESheetProperty.OWN]: [formatSheetOwn(textdraw.own ?? [])],
    [ESheetProperty.PREFAB]: [],
    [ESheetProperty.PREFAB_VERSION]: [],
    [ESheetProperty.PREFAB_PLACE]: [],
    [ESheetProperty.PREFAB_SCALE]: [],
    [ESheetProperty.PREFAB_WITHOUT]: [],
    [ESheetProperty.PREFAB_ARRANGED]: [],
    [ESheetProperty.PREFAB_SETTINGS]: [],
    [ESheetProperty.PIECE]: [],
    [ESheetProperty.PIECE_PLACE]: [],
    [ESheetProperty.PIECE_SCREEN]: [],
    [ESheetProperty.PIECE_SETTINGS]: [],
    [ESheetProperty.PIECE_WITHOUT]: [],
    [ESheetProperty.PIECE_ARRANGED]: [],
  };
}

/**
 * @description
 * Work out what a number written in a sheet comes to in a TextDraw.
 * A number the game holds as a 32-bit float is brought to the float32 nearest to it, once, after the offset
 * of the groups around it is added: to both numbers of a position, and to the x of a text size that the game reads
 * as a place. Everything else is held as it is written.
 * See "It places them" in docs/dsl.md.
 *
 * @param property - The property the value is written for
 * @param component - Which of the values of the property it is, from 0
 * @param written - The value as written
 * @param offset - The sum of the origins of the groups around the rule
 * @param isPlace - Whether the game reads the x of the text size of the TextDraw as a place
 * @returns The value as the TextDraw holds it. A float too large for 32 bits comes out as one that is not finite.
 */
export function toSheetField(property: TSheetProperty, component: number, written: TSheetScalar, offset: IVector2, isPlace: boolean): TSheetScalar {
  if (typeof written !== "number" || SHEET_PROPERTY_SPECS[property].kind !== ESheetPropertyKind.FLOAT) {
    return written;
  }

  const isMoved = property === ESheetProperty.POSITION || (property === ESheetProperty.TEXT_SIZE && component === 0 && isPlace);
  const shift = component === 0 ? offset.x : offset.y;

  return toFloat32(isMoved ? shift + written : written);
}

/**
 * @description
 * Take a number from what a sheet has read, or what stands in for it when none was written
 *
 * @param value - What was read
 * @param fallback - What stands in for it
 * @returns The number, or the stand-in
 */
function toNumber(value: TNullable<TSheetScalar> | undefined, fallback: number): number {
  return typeof value === "number" ? value : fallback;
}

/**
 * @description
 * Take a switch from what a sheet has read, or what stands in for it when none was written
 *
 * @param value - What was read
 * @param fallback - What stands in for it
 * @returns Whether the switch is on
 */
function toSwitch(value: TNullable<TSheetScalar> | undefined, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * @description
 * Take a text from what a sheet has read, or what stands in for it when none was written
 *
 * @param value - What was read
 * @param fallback - What stands in for it
 * @returns The text, or the stand-in
 */
function toText(value: TNullable<TSheetScalar> | undefined, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * @description
 * Make the TextDraw of a rule from what a sheet has read for it.
 * Whatever was not written is the default, and every value is taken as it is given: the floats are expected
 * as float32 already, as toSheetField makes them. Which group it is in is not for its rule to say: it is given as in none.
 *
 * @param id - The id of the TextDraw
 * @param name - Its name
 * @param fields - The values that were read for it, by property
 * @returns The TextDraw
 */
export function toSheetTextDraw(id: string, name: string, fields: TSheetWrittenFields): ITextDraw {
  const { letterSize, position, preview, textSize } = DEFAULT_TEXTDRAW;
  const read = (property: TSheetProperty, component: number = 0) => fields[property]?.[component];
  const part = read(ESheetProperty.PART);
  const [own] = parseSheetOwn(toText(read(ESheetProperty.OWN), ""));

  return {
    id,
    name,
    group: DEFAULT_TEXTDRAW.group,
    ...typeof part === "string" ? { part, ...own.length === 0 ? null : { own } } : null,
    scope: Object.values(EScope).find(scope => scope === read(ESheetProperty.SCOPE)) ?? DEFAULT_TEXTDRAW.scope,
    text: toText(read(ESheetProperty.TEXT), DEFAULT_TEXTDRAW.text),
    position: {
      x: toNumber(read(ESheetProperty.POSITION, 0), position.x),
      y: toNumber(read(ESheetProperty.POSITION, 1), position.y),
    },
    letterSize: {
      x: toNumber(read(ESheetProperty.LETTER_SIZE, 0), letterSize.x),
      y: toNumber(read(ESheetProperty.LETTER_SIZE, 1), letterSize.y),
    },
    textSize: {
      x: toNumber(read(ESheetProperty.TEXT_SIZE, 0), textSize.x),
      y: toNumber(read(ESheetProperty.TEXT_SIZE, 1), textSize.y),
    },
    alignment: Object.values(EAlignment).find(alignment => alignment === read(ESheetProperty.ALIGNMENT)) ?? DEFAULT_TEXTDRAW.alignment,
    color: toNumber(read(ESheetProperty.COLOR), DEFAULT_TEXTDRAW.color),
    useBox: toSwitch(read(ESheetProperty.USE_BOX), DEFAULT_TEXTDRAW.useBox),
    boxColor: toNumber(read(ESheetProperty.BOX_COLOR), DEFAULT_TEXTDRAW.boxColor),
    shadow: toNumber(read(ESheetProperty.SHADOW), DEFAULT_TEXTDRAW.shadow),
    outline: toNumber(read(ESheetProperty.OUTLINE), DEFAULT_TEXTDRAW.outline),
    backgroundColor: toNumber(read(ESheetProperty.BACKGROUND_COLOR), DEFAULT_TEXTDRAW.backgroundColor),
    font: Object.values(EFont).find(font => font === read(ESheetProperty.FONT)) ?? DEFAULT_TEXTDRAW.font,
    proportional: toSwitch(read(ESheetProperty.PROPORTIONAL), DEFAULT_TEXTDRAW.proportional),
    selectable: toSwitch(read(ESheetProperty.SELECTABLE), DEFAULT_TEXTDRAW.selectable),
    preview: {
      model: toNumber(read(ESheetProperty.PREVIEW_MODEL), preview.model),
      rotation: {
        x: toNumber(read(ESheetProperty.PREVIEW_ROTATION, 0), preview.rotation.x),
        y: toNumber(read(ESheetProperty.PREVIEW_ROTATION, 1), preview.rotation.y),
        z: toNumber(read(ESheetProperty.PREVIEW_ROTATION, 2), preview.rotation.z),
      },
      zoom: toNumber(read(ESheetProperty.PREVIEW_ZOOM), preview.zoom),
      vehicleColors: [
        toNumber(read(ESheetProperty.PREVIEW_VEHICLE_COLORS, 0), preview.vehicleColors[0]),
        toNumber(read(ESheetProperty.PREVIEW_VEHICLE_COLORS, 1), preview.vehicleColors[1]),
      ],
    },
  };
}
