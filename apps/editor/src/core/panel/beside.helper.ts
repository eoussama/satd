import type { TNullable } from "@eoussama/core";

import { BESIDE_OFFSETS } from "../consts/panel.const.ts";



/**
 * @description
 * Tell how far to the left of what opens it something is to open that would cover the panel otherwise: beside the panel, so that everything in that stays in view,
 * or as far as a narrow window leaves room for
 *
 * @param opener - What opens it, or null while it is not there
 * @param width - How wide what opens is, in CSS pixels
 * @returns The space between the two, in CSS pixels
 */
export function getBesideOffset(opener: TNullable<Element>, width: number): number {
  const { near, panel } = BESIDE_OFFSETS;
  const left = opener?.getBoundingClientRect().left ?? 0;
  const edge = opener?.closest("[data-panel]")?.getBoundingClientRect().left ?? left - near + panel;

  return Math.min(left - edge + panel, Math.max(near, left - width - near));
}
