import type { TNullable } from "@eoussama/core";

import { BESIDE_OFFSETS } from "../consts/panel.const.ts";



/**
 * @description
 * Tell how far from what opens it something is to open that would cover the panel otherwise: beside the panel, so that everything in that stays in view,
 * or as far as a narrow window leaves room for
 *
 * @param opener - What opens it, or null while it is not there
 * @param width - How wide what opens is, in CSS pixels
 * @param side - The side of the opener it opens on. It is the right one where the panel is at the left, as in a language that is read from there.
 * @returns The space between the two, in CSS pixels
 */
export function getBesideOffset(opener: TNullable<Element>, width: number, side: string = "left"): number {
  const { near, panel } = BESIDE_OFFSETS;
  const box = opener?.getBoundingClientRect() ?? new DOMRect();
  const around = opener?.closest("[data-panel]")?.getBoundingClientRect();
  const [room, edge] = side === "right" ? [window.innerWidth - box.right, around && around.right - box.right] : [box.left, around && box.left - around.left];

  return edge === undefined ? near : Math.min(edge + panel, Math.max(near, room - width - near));
}
