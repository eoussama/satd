import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { IToolDrag } from "../types/tool.type.ts";

import { EToolKind } from "../enums/tool-kind.enum.ts";
import { readPickedPrefab } from "../prefab/pick.helper.ts";
import { createPrefabDrag, placePrefab } from "../prefab/place.helper.ts";
import { createDrawDrag, placeTextDraw } from "./draw-drag.helper.ts";



/**
 * @description
 * Begin what a drag does with a tool that is taken up: draw a TextDraw of its kind, or put the prefab there that was picked last
 *
 * @param start - Where the pointer went down, in world units
 * @param kind - What the tool draws or puts on the canvas
 * @returns The drag, or null when there is no prefab, or it cannot be put here
 */
export function createPutDrag(start: IPoint, kind: TToolKind): TNullable<IToolDrag> {
  if (kind !== EToolKind.PREFAB) {
    return createDrawDrag(start, kind);
  }

  const prefab = readPickedPrefab();

  return prefab === null ? null : createPrefabDrag(prefab);
}

/**
 * @description
 * Do what a click does with a tool that is taken up: put a TextDraw of its kind and of the usual size there, or the prefab that was picked last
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

  const prefab = readPickedPrefab();

  if (prefab !== null) {
    placePrefab(prefab, point, isFree);
  }
}
