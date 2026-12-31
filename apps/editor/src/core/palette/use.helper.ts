import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor } from "@satd/model";

import { listNamed } from "@satd/model";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { findWork, listLoaded } from "../tabs/work.helper.ts";



/**
 * @description
 * Count the colors of a project that follow a color of a palette. A button with a box and letters of that color has two, and the hover color is one as well.
 *
 * @param document - The document
 * @param hover - What the hover color follows, or null where it follows nothing
 * @param named - The color
 * @returns How many there are
 */
function countNamed(document: IDocument, hover: TNullable<INamedColor>, named: Pick<INamedColor, "color" | "palette">): number {
  return [...listNamed(document).map(place => place.named), ...hover === null ? [] : [hover]].filter(({ color, palette }) => color === named.color && palette === named.palette).length;
}

/**
 * @description
 * Count the colors that follow a color of a palette in the other projects this window has open
 *
 * @param named - The color
 * @returns How many there are
 */
function countElsewhere(named: Pick<INamedColor, "color" | "palette">): number {
  const { id } = useProjectStore.getState();

  return listLoaded().filter(other => other !== id).reduce((count, other) => {
    const work = findWork(other);

    return work === null ? count : count + countNamed(work.document.history.present.state, work.view.hoverNamed, named);
  }, 0);
}

/**
 * @description
 * Tell how often a color of a palette is used: in the project that is on, and in the others that are open where any uses it
 *
 * @param document - The document of the project that is on
 * @param named - The color
 * @returns How often, as "Used 5 times here, 3 in other tabs"
 */
export function describeUse(document: IDocument, named: Pick<INamedColor, "color" | "palette">): string {
  const [here, elsewhere] = [countNamed(document, useViewStore.getState().hoverNamed, named), countElsewhere(named)];
  const use = here === 0 ? "Not used here" : here === 1 ? "Used once here" : `Used ${here} times here`;

  return elsewhere === 0 ? use : `${use}, ${elsewhere} in other tabs`;
}
