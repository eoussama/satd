import type { IPalette } from "@satd/model";

import type { IPaletteStep } from "../types/palette.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteListStore } from "../../state/palette-list.state.ts";
import { toPlainName } from "../character/plain.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId, createPaletteId } from "../utils/id.ts";
import { addColor, PALETTE_NAME, readPalettesPart } from "./add.helper.ts";
import { collectPalette, followColors, hasColors } from "./collect.helper.ts";



/*
 * What is done to palettes in their section of the properties, with what the list shows of it: a palette that was just made is open, with its name to be typed over,
 * and a color that was has its page open.
 */

/**
 * @description
 * The color a new one of a palette starts as
 */
const WHITE = 0xFFFFFFFF;

/**
 * @description
 * Put a new palette among those of the browser, and show it in the list with its name to be typed over. What is typed there is of the same step.
 *
 * @param palette - The palette
 * @param step - What else belongs to the step
 */
function addShown(palette: IPalette, step: Pick<IPaletteStep, "label" | "update"> = {}): void {
  const mergeKey = `add-palette-${createId()}`;
  const added = readPalettesPart().addPalette(palette, { ...step, mergeKey });

  if (added !== null) {
    const { fold, rename, show } = usePaletteListStore.getState();

    show(null);
    fold(added.id, true);
    rename({ id: added.id, mergeKey });
  }
}

/**
 * @description
 * Make a palette with no color in it
 */
export function addEmptyPalette(): void {
  addShown({ id: createPaletteId(), name: PALETTE_NAME, colors: [] });
}

/**
 * @description
 * Check if the project that is on has any color of its own a palette could be made of
 *
 * @returns True if it has, false otherwise
 */
export function hasOwnColors(): boolean {
  return hasColors(useDocumentStore.getState().history.present.state);
}

/**
 * @description
 * Make a palette of the colors of the project that is on, which it is called as, and have everything follow it that has one of them. The picture stays the very same.
 */
export function addFromColors(): void {
  const { state } = useDocumentStore.getState().history.present;
  const name = state.name.trim();
  const palette = collectPalette(state, name === "" ? PALETTE_NAME : name);

  if (palette.colors.length > 0) {
    addShown(palette, { label: t("palette.makeAPalette"), update: document => followColors(document, palette) });
  }
}

/**
 * @description
 * Give a palette the name that was typed, as one step, and be done with typing it. With nothing in it that is no name, and the palette keeps the one it has.
 * Another palette of the browser that is called so has it get a number behind that.
 * The name of one that was only just made is of the step that made it, unless something else was done since.
 *
 * @param palette - The palette
 * @param text - What was typed
 */
export function givePaletteName(palette: IPalette, text: string): void {
  const { rename, renaming } = usePaletteListStore.getState();
  const { history } = useDocumentStore.getState();
  const mergeKey = renaming?.id === palette.id ? renaming.mergeKey : null;
  const { changePalette, giveFreeName } = readPalettesPart();
  const typed = toPlainName(text).trim();
  const { name } = typed === "" ? palette : giveFreeName({ ...palette, name: typed });
  const isFresh = mergeKey !== null && history.mergeKey === mergeKey;

  rename(null);

  if (name !== palette.name) {
    changePalette(palette.id, current => ({ ...current, name }), isFresh ? { mergeKey, label: history.present.label?.replace(palette.name, () => name) } : {});
  }
}

/**
 * @description
 * Put a color into a palette, and open its page with its name to be typed over
 *
 * @param palette - The palette
 */
export function addShownColor(palette: IPalette): void {
  const fresh = addColor(palette, WHITE);

  if (fresh !== null) {
    usePaletteListStore.getState().show({ palette: palette.id, color: fresh.color, fresh });
  }
}

/**
 * @description
 * Take a palette out, at once: undo brings it back. What followed it keeps its color, which is said.
 *
 * @param palette - The palette
 */
export function removePalette(palette: IPalette): void {
  if (readPalettesPart().changePalette(palette.id, () => null)) {
    notify(t("palette.deletedNameWhereItWasUsedThe", { name: palette.name }));
  }
}
