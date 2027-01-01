import type { IPalette } from "@satd/model";

import type { IPaletteChange } from "../types/palette.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * Tell what became of the colors of a palette
 *
 * @param before - The palette as it was
 * @param after - The palette as it is
 * @returns What a step is called that does it, for each thing that was done
 */
function describeColors(before: IPalette, after: IPalette): ReadonlyArray<string> {
  const [gone, added] = [before.colors.filter(({ id }) => after.colors.every(color => color.id !== id)), after.colors.filter(({ id }) => before.colors.every(color => color.id !== id))];
  const changed = before.colors.flatMap((color) => {
    const now = after.colors.find(({ id }) => id === color.id);

    return now === undefined || (now.name === color.name && now.color === color.color) ? [] : [t(now.color === color.color ? "palette.renameName" : "palette.changeName", { name: color.name })];
  });

  return [...changed, ...gone.map(({ name }) => t("palette.deleteName", { name })), ...added.map(() => t("palette.describe.addColor"))];
}

/**
 * @description
 * Tell what a step is called that does something to palettes, by what became of them. It is called so in every tab it comes to.
 *
 * @param changes - What became of each palette, at least one
 * @returns The name of the step
 */
export function describePaletteStep(changes: ReadonlyArray<IPaletteChange>): string {
  const [change, ...others] = changes;

  if (change === undefined || others.length > 0) {
    return t("palette.describe.changePalettes");
  }

  const { after, before } = change;

  if (before === null || after === null) {
    return t(before === null ? "palette.addName" : "palette.deleteName", { name: (before ?? after)?.name ?? "" });
  }

  const [color, ...more] = describeColors(before, after);

  if (before.name !== after.name && color === undefined) {
    return t("palette.renameName", { name: before.name });
  }

  return before.name === after.name && color !== undefined && more.length === 0 ? color : t("palette.changeName", { name: before.name });
}
