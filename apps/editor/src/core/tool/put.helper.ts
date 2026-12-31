import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { IToolDrag } from "../types/tool.type.ts";

import { EToolKind } from "../enums/tool-kind.enum.ts";
import { createPieceDrag, placePiece } from "../piece/place.helper.ts";
import { readPut } from "../prefab/pick.helper.ts";
import { createPrefabDrag, placePrefab } from "../prefab/place.helper.ts";
import { createDrawDrag, placeTextDraw } from "./draw-drag.helper.ts";



/**
 * @description
 * Begin what a drag does with a tool that is taken up: draw a TextDraw of its kind or what was picked last that is ready-made,
 * or put the prefab there that was
 *
 * @param start - Where the pointer went down, in world units
 * @param kind - What the tool draws or puts on the canvas
 * @returns The drag, or null when there is no prefab, or it cannot be put here
 */
export function createPutDrag(start: IPoint, kind: TToolKind): TNullable<IToolDrag> {
  if (kind !== EToolKind.PREFAB) {
    return createDrawDrag(start, kind);
  }

  const put = readPut();

  if (typeof put === "string") {
    return createPieceDrag(put, start);
  }

  return put === null ? null : createPrefabDrag(put);
}

/**
 * @description
 * Do what a click does with a tool that is taken up: put a TextDraw of its kind and of the usual size there,
 * or what was picked last: something ready-made, of its usual size too, or a prefab
 *
 * @param point - Where it clicked, in world units
 * @param kind - What the tool draws or puts on the canvas
 * @param isFree - Whether it catches on nothing, as it does with Control or Command held
 */
export function putDrawn(point: IPoint, kind: TToolKind, isFree: boolean): void {
  if (kind !== EToolKind.PREFAB) {
    placeTextDraw(point, kind, isFree);

    return;
  }

  const put = readPut();

  if (typeof put === "string") {
    placePiece(put, point, isFree);
  }
  else if (put !== null) {
    placePrefab(put, point, isFree);
  }
}
