import type { TNullable } from "@eoussama/core";
import type { IDocument, IPalette } from "@satd/model";

import { t } from "@satd/language";
import { isSamePalette } from "@satd/model";
import { listPalettes } from "./list.helper.ts";
import { listUses } from "./use.helper.ts";



/**
 * @description
 * How many things that became of the colors of a palette are said one by one. More than that are one change of the palette.
 */
const SAID = 3;

/**
 * @description
 * What palettes a project has beside the others of the browser at one moment
 */
export interface IPaletteMoment {

  /**
   * @description
   * The document of the project
   */
  readonly document: IDocument;

  /**
   * @description
   * The palettes of the browser
   */
  readonly shared: ReadonlyArray<IPalette>;
}

/**
 * @description
 * Say what became of the colors of a palette
 *
 * @param before - The palette as it was
 * @param after - The palette as it is
 * @param document - The document of the project, for how much of it follows
 * @returns What became of each that is another now
 */
function describeColors(before: IPalette, after: IPalette, document: IDocument): ReadonlyArray<string> {
  const isKnown = (palette: IPalette, id: string): boolean => palette.colors.some(color => color.id === id);
  const changed = after.colors.flatMap(({ color, id, name }) => {
    const known = before.colors.find(other => other.id === id);
    const count = known === undefined || known.color === color ? 0 : listUses(document).filter(({ named }) => named.palette === after.id && named.color === id).length;

    return known === undefined
      ? [t("palette.say.nameAddedToName2", { name, name2: after.name })]
      : [
          ...known.name === name ? [] : [t("palette.say.nameRenamedToName2", { name: known.name, name2: name })],
          ...known.color === color ? [] : [count === 0 ? t("palette.nameChanged", { name }) : t("palette.nameChangedCountFollow", { name, count })],
        ];
  });

  return [...changed, ...before.colors.filter(({ id }) => !isKnown(after, id)).map(({ name }) => t("palette.nameDeleted", { name }))];
}

/**
 * @description
 * Say to whoever does not see it what became of the palettes from one moment to another, whatever did it: a tab, another window, or an undo.
 * One that only came into the project, or went from it, is where it was for whoever lists them.
 *
 * @param before - The moment before
 * @param after - The moment after, of the same project
 * @returns What did, or null when nothing became of them
 */
export function describePalettes(before: IPaletteMoment, after: IPaletteMoment): TNullable<string> {
  if (before.shared === after.shared && before.document.palettes === after.document.palettes) {
    return null;
  }

  const [old, now] = [before, after].map(({ document, shared }) => listPalettes(document, shared).map(({ palette }) => palette)) as [Array<IPalette>, Array<IPalette>];

  const said = [
    ...now.flatMap((palette) => {
      const known = old.find(({ id }) => id === palette.id);

      if (known === undefined) {
        return [t("palette.nameAdded", { name: palette.name })];
      }

      if (isSamePalette(known, palette)) {
        return [];
      }

      const colors = describeColors(known, palette, after.document);

      return [...known.name === palette.name ? [] : [t("palette.say.nameRenamedToName2", { name: known.name, name2: palette.name })], ...colors.length > SAID ? [t("palette.nameChanged", { name: palette.name })] : colors];
    }),
    ...old.filter(({ id }) => now.every(palette => palette.id !== id)).map(({ name }) => t("palette.nameDeleted", { name })),
  ];

  return said.length === 0 ? null : said.join(". ");
}
