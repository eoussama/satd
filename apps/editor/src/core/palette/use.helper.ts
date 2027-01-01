import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, INamedPlace, TPieceSetting } from "@satd/model";

import { t } from "@satd/language";
import { listNamed } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createLaid } from "../piece/laid.helper.ts";
import { findWork, listLoaded } from "../tabs/work.helper.ts";



/**
 * @description
 * Leave out of what some colors follow what they have from elsewhere
 *
 * @param named - What each follows, if any does
 * @param isTaken - Tells which are had from elsewhere
 * @returns What the others follow
 */
function omitTaken<T extends string>(named: Partial<Readonly<Record<T, INamedColor>>> | undefined, isTaken: (field: T) => boolean): Partial<Record<T, INamedColor>> {
  return Object.fromEntries(Object.entries(named ?? {}).filter(([field]) => !isTaken(field as T))) as Partial<Record<T, INamedColor>>;
}

/**
 * @description
 * List the colors in a document that follow one of a palette as somebody would count them: what is ready-made has one for each color it is set to,
 * and none for the parts that have it from there, and a setting of a prefab is one for all that takes it. What a copy was given for a setting is what is drawn of it.
 *
 * @param document - The document
 * @returns Each, and where it is
 */
export function listUses(document: IDocument): ReadonlyArray<INamedPlace> {
  const isLaid = createLaid(document);

  return listNamed({
    ...document,
    textdraws: document.textdraws.filter(({ named }) => named !== undefined).map(textdraw => ({ ...textdraw, named: omitTaken(textdraw.named, field => isLaid(textdraw, field)) })),
    groups: document.groups.filter(isPiece).map(group => ({ ...group, piece: { ...group.piece, named: omitTaken(group.piece.named, (field: TPieceSetting) => group.piece.settings?.[field] !== undefined) } })),
  });
}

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
  return [...listUses(document).map(place => place.named), ...hover === null ? [] : [hover]].filter(({ color, palette }) => color === named.color && palette === named.palette).length;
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
  const use = here === 0 ? t("palette.notUsedHere") : t("palette.usedCountTimesHere", { count: here });

  return elsewhere === 0 ? use : t("palette.useElsewhereInOtherTabs", { use, elsewhere });
}
