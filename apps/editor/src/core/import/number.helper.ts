import type { IPawnArgument, IPawnImported } from "@satd/pawn";
import type { IPoint } from "@satd/viewport";

import { DEFAULT_TEXTDRAW } from "@satd/model";
import { readArgument } from "../export/argument.helper.ts";



/*
 * Where a script passes a whole number for a float, the compiler passes its bits, and the pawn package gives the TextDraw what they make,
 * as the game is given. The bits of some make no number at all: those of -1 do not. A document has no place for that, and a project
 * that had one could not be opened again. So it is taken out here, before a TextDraw that was read goes anywhere.
 */

/**
 * @description
 * Find the arguments that gave a TextDraw what is no number, or a number without an end
 *
 * @param imported - The TextDraw, as the pawn package read it
 * @returns The arguments, none for nearly every TextDraw
 */
export function findLostNumbers(imported: IPawnImported): Array<IPawnArgument> {
  const { textdraw, create, calls } = imported;

  return [create, ...calls].filter(call => call.isApplied).flatMap(call => call.arguments).filter(({ argument, isLocked }) => {
    const value = readArgument(textdraw, argument);

    return !isLocked && typeof value === "number" && !Number.isFinite(value);
  });
}

/**
 * @description
 * Put the numbers a new TextDraw has in place of the ones a point has none for
 *
 * @param point - The point
 * @param initial - The point a new TextDraw has
 * @returns The point, all of it in numbers
 */
function fillPoint(point: IPoint, initial: IPoint): IPoint {
  return { x: Number.isFinite(point.x) ? point.x : initial.x, y: Number.isFinite(point.y) ? point.y : initial.y };
}

/**
 * @description
 * Give a TextDraw the values a new one has in place of what is no number, and have the arguments that gave it that written back
 * as they are, the way the package has it for whatever else a TextDraw does not hold
 *
 * @param imported - The TextDraw, as the pawn package read it
 * @param lost - The arguments that gave it what is no number
 * @returns The TextDraw as a document can hold it, or the very same one when nothing is lost
 */
export function fillLostNumbers(imported: IPawnImported, lost: ReadonlyArray<IPawnArgument>): IPawnImported {
  if (lost.length === 0) {
    return imported;
  }

  const { textdraw, verbatim } = imported;
  const { position, letterSize, textSize, preview } = textdraw;
  const { rotation, zoom } = preview;
  const initial = DEFAULT_TEXTDRAW;

  return {
    ...imported,
    textdraw: {
      ...textdraw,
      position: fillPoint(position, initial.position),
      letterSize: fillPoint(letterSize, initial.letterSize),
      textSize: fillPoint(textSize, initial.textSize),
      preview: {
        ...preview,
        rotation: { ...fillPoint(rotation, initial.preview.rotation), z: Number.isFinite(rotation.z) ? rotation.z : initial.preview.rotation.z },
        zoom: Number.isFinite(zoom) ? zoom : initial.preview.zoom,
      },
    },
    verbatim: { ...verbatim, ...Object.fromEntries(lost.map(({ argument, source }) => [argument, source])) },
  };
}
