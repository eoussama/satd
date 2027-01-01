import type { TNullable } from "@eoussama/core";
import type { IDocument, IPalette } from "@satd/model";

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
      ? [`${name} added to ${after.name}`]
      : [
          ...known.name === name ? [] : [`${known.name} renamed to ${name}`],
          ...known.color === color ? [] : [count === 0 ? `${name} changed` : `${name} changed, ${count} follow${count === 1 ? "s" : ""} it`],
        ];
  });

  return [...changed, ...before.colors.filter(({ id }) => !isKnown(after, id)).map(({ name }) => `${name} deleted`)];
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
        return [`${palette.name} added`];
      }

      if (isSamePalette(known, palette)) {
        return [];
      }

      const colors = describeColors(known, palette, after.document);

      return [...known.name === palette.name ? [] : [`${known.name} renamed to ${palette.name}`], ...colors.length > SAID ? [`${palette.name} changed`] : colors];
    }),
    ...old.filter(({ id }) => now.every(palette => palette.id !== id)).map(({ name }) => `${name} deleted`),
  ];

  return said.length === 0 ? null : said.join(". ");
}
