import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor, TColor } from "@satd/model";

import type { IColorFollowing, IFreshColor, IPaletteStep, TPaletteMaker, TPalettesPart } from "../types/palette.type.ts";

import { invariant } from "@eoussama/core";
import { toDerivedId } from "@satd/dsl";
import { t } from "@satd/language";
import { findFreeColorName, isColorName, MAX_NAME_LENGTH, tidyColorName, toNamedColor, withPaletteColor } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { createId, createPaletteId } from "../utils/id.ts";
import { nameColor } from "./look.helper.ts";



/*
 * How a color comes into a palette and has its name, for what is loaded once palettes are there. A color is made under a name of its own,
 * and the name that is typed over it right after that is of the same step.
 */

/**
 * @description
 * What the step is called that makes a color, with the name it is given right after that
 */
const ADD_LABEL = t("palette.add.addColor");

/**
 * @description
 * What the first palette is called, until somebody gives it a name. One that is there already has it counted on.
 */
export const PALETTE_NAME = t("palette.add.palette1");

/**
 * @description
 * What is said of a name that no color can have
 */
const NAME_RULE = t("palette.aNameHasLettersDigitsAndStarts", { maxNameLength: MAX_NAME_LENGTH });

/**
 * @description
 * Read what changes palettes. Whatever asks for it here shows only once that is loaded.
 *
 * @returns The functions
 */
export function readPalettesPart(): TPalettesPart {
  const part = PALETTES_PART.get();

  invariant(part, "What changes palettes is not loaded");

  return part;
}

/**
 * @description
 * Make a color for a palette, under a name no other color of it has
 *
 * @param color - The color
 * @param known - The colors the palette has
 * @returns The color
 */
function toPaletteColor(color: TColor, known: ReadonlyArray<IPaletteColor>): IPaletteColor {
  const name = findFreeColorName(nameColor(color), known.map(other => other.name));

  return { id: toDerivedId(name, new Set(known.map(({ id }) => id))), name, color };
}

/**
 * @description
 * Make the change of a palette that gives a color of it another value, whatever became of its name meanwhile
 *
 * @param id - The id of the color
 * @param value - The value
 * @returns The change
 */
export function toValueChange(id: string, value: TColor): TPaletteMaker {
  return (palette) => {
    const known = palette.colors.find(color => color.id === id);

    return known === undefined || known.color === value ? palette : withPaletteColor(palette, { ...known, color: value });
  };
}

/**
 * @description
 * Put a color into a palette, or into the first one there is, as one step
 *
 * @param palette - The palette, or null for a new one
 * @param color - The color
 * @param following - What is to follow it from the start, or null for nothing
 * @returns The color that was made, or null where none was, as in a palette that is full
 */
export function addColor(palette: TNullable<IPalette>, color: TColor, following: TNullable<IColorFollowing> = null): TNullable<IFreshColor> {
  const { addPalette, changePalette } = readPalettesPart();
  const holder = palette ?? { id: createPaletteId(), name: PALETTE_NAME, colors: [] };
  const made = toPaletteColor(color, holder.colors);
  const fresh: IFreshColor = { palette: holder.id, color: made.id, mergeKey: `add-color-${createId()}` };
  let isMade = false;

  const make = (update?: IPaletteStep["update"]): void => {
    const step = { label: ADD_LABEL, mergeKey: fresh.mergeKey, ...update === undefined ? null : { update } };

    isMade = palette === null
      ? addPalette(withPaletteColor(holder, made), step) !== null
      : withPaletteColor(palette, made) !== palette && changePalette(palette.id, current => withPaletteColor(current, made), step);
  };

  if (following === null) {
    make();
  }
  else {
    following.followNew(toNamedColor(holder, made), make);
  }

  return isMade ? fresh : null;
}

/**
 * @description
 * Tell what keeps a color of a palette from being called what was typed
 *
 * @param palette - The palette
 * @param id - The id of the color
 * @param text - What was typed
 * @returns What is wrong with it, in a sentence, or null when nothing is
 */
export function checkColorName(palette: IPalette, id: string, text: string): TNullable<string> {
  const name = tidyColorName(text);

  if (!isColorName(name)) {
    return NAME_RULE;
  }

  return palette.colors.some(color => color.id !== id && color.name.toLowerCase() === name.toLowerCase()) ? t("palette.theNameNameIsTakenInName2", { name, name2: palette.name }) : null;
}

/**
 * @description
 * Give a color of a palette another name, as one step. Everything that follows it goes on following it.
 * The name of one that was only just made is of the step that made it, unless something else was done since.
 *
 * @param palette - The palette, which can be called so by checkColorName
 * @param id - The id of the color
 * @param text - What was typed for its name
 * @param fresh - The color as it was made, or null for one that was there
 */
export function giveColorName(palette: Pick<IPalette, "id">, id: string, text: string, fresh: TNullable<IFreshColor> = null): void {
  const name = tidyColorName(text);
  const isFresh = fresh !== null && fresh.palette === palette.id && fresh.color === id && useDocumentStore.getState().history.mergeKey === fresh.mergeKey;

  readPalettesPart().changePalette(palette.id, (current) => {
    const color = current.colors.find(other => other.id === id);

    return color === undefined ? current : withPaletteColor(current, { ...color, name });
  }, isFresh ? { label: ADD_LABEL, mergeKey: fresh.mergeKey } : {});
}
