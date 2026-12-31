import type { TColor } from "@satd/model";

import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IColorField } from "../types/property.type.ts";
import type { IColorGoal, ITakenColor } from "../types/sample.type.ts";

import { formatHexColor, toChannels, withAlpha } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSampleStore } from "../../state/sample.state.ts";
import { copyText } from "../clipboard/text.helper.ts";
import { COLOR_FIELDS, COLOR_ROLES, MAIN_COLOR_FIELDS } from "../consts/fields.const.ts";
import { COLOR_HINTS, COPY_HINT } from "../consts/sample.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { EColorRole } from "../enums/color-role.enum.ts";
import { toFollowEdit } from "../palette/field.helper.ts";
import { changeSelection, toSetEdit } from "../properties/edit.helper.ts";
import { changeField, listReaders } from "../properties/readers.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";



/**
 * @description
 * How opaque a color is that hides all of what lies behind it
 */
const SOLID = 255;

/**
 * @description
 * Work out what a color becomes that takes the place of another. One a TextDraw was given brings its own alpha.
 * One that only shows has none, and leaves the alpha there was, but for one of 0, with which nobody would see what became of it.
 *
 * @param taken - The color that was taken
 * @param before - The color it takes the place of
 * @returns The color, alpha included
 */
export function toGivenColor(taken: ITakenColor, before: TColor): TColor {
  const { alpha } = toChannels(before);

  return taken.isGiven ? taken.color : withAlpha(taken.color, alpha === 0 ? SOLID : alpha);
}

/**
 * @description
 * Make the change that gives a TextDraw a color that was taken from the screen. This is the one place where such a color becomes that of a TextDraw.
 * One that follows a color of a palette has the TextDraw follow it as well.
 *
 * @param toField - Tells which of its colors a TextDraw is given it as
 * @param taken - The color
 * @returns The change
 */
export function toTakenEdit(toField: (textdraw: Parameters<TTextDrawEdit>[0]) => IColorField, taken: ITakenColor): TTextDrawEdit {
  return (textdraw) => {
    const field = toField(textdraw);

    const given = toSetEdit(field, toGivenColor(taken, field.read(textdraw)))(textdraw);

    return taken.named === undefined ? given : toFollowEdit(field, taken.named)(given);
  };
}

/**
 * @description
 * Give a color that was taken from the screen to what it was taken for, as one step:
 * to the color the tool was taken up from, or else to each selected TextDraw as its main one, the color of its letters or of its box, or its tint.
 * With nothing selected it is copied as Pawn writes it. The browser is asked for the clipboard at once, so in the very press this is called in.
 *
 * @param taken - The color
 */
export function giveColor(taken: ITakenColor): void {
  const { goal } = useSampleStore.getState();
  const kinds = new Set(getSelectedTextDraws(useDocumentStore.getState()).map(getTextDrawKind));
  const [kind] = kinds;

  if (goal !== null) {
    goal.give(taken);
  }
  else if (kind === undefined) {
    const text = formatHexColor(taken.color);

    void copyText(text, `Copied ${text}`);
  }
  else {
    changeSelection(kinds.size === 1 ? MAIN_COLOR_FIELDS[kind].action : COLOR_FIELDS.color.action, toTakenEdit(textdraw => MAIN_COLOR_FIELDS[getTextDrawKind(textdraw)], taken));
  }
}

/**
 * @description
 * Say what a click with the color picker does for some TextDraws, as whole sentences: one for each thing a color can be to them
 *
 * @param names - What the TextDraws are called
 * @param role - What the color is to them
 * @returns What it does
 */
function describeFor(names: ReadonlyArray<string>, role: keyof typeof COLOR_HINTS): string {
  const { one, several } = COLOR_HINTS[role];
  const [name] = names;

  return name !== undefined && names.length === 1 ? one(name) : several(names.length);
}

/**
 * @description
 * Say what a click with the color picker does as things are now
 *
 * @returns What it does, in a few words
 */
export function describeColorGoal(): string {
  const { goal } = useSampleStore.getState();
  const selected = getSelectedTextDraws(useDocumentStore.getState());
  const fields = new Set(selected.map(textdraw => MAIN_COLOR_FIELDS[getTextDrawKind(textdraw)]));
  const [field] = fields;

  if (goal !== null) {
    return goal.hint;
  }

  return field === undefined ? COPY_HINT : describeFor(selected.map(({ name }) => name), fields.size === 1 ? COLOR_ROLES.get(field) ?? EColorRole.ANY : EColorRole.ANY);
}

/**
 * @description
 * Have a color taken for one field of what is selected: it goes to those the game reads it for, and to no other color of theirs
 *
 * @param field - The field
 * @param back - What has the keys again after that
 * @returns What the color is taken for
 */
export function toFieldGoal(field: IColorField, back: IColorGoal["back"]): IColorGoal {
  const readers = listReaders(field, getSelectedTextDraws(useDocumentStore.getState()));

  return {
    hint: describeFor(readers.map(({ name }) => name), COLOR_ROLES.get(field) ?? EColorRole.ANY),
    give: taken => changeField(field, toTakenEdit(() => field, taken)),
    back,
  };
}
