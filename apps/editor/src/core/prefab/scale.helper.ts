import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IAxisStretch, TScaler } from "@satd/prefab";
import type { ISize } from "@satd/viewport";

import type { IAxisScale, IScale, IScaled } from "../types/scale.type.ts";

import { stretchCopies, stretchPieces } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { readScaled, scaleTextDraw } from "../resize/scale.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";



/*
 * A copy of a prefab that is larger or smaller than the prefab, or not as wide for its height. How many times as large it is is kept with it, and what it follows is
 * scaled by that, with the rules the handles around several TextDraws go by: the game does not scale all of what it draws.
 */

/**
 * @description
 * Make what scales the TextDraws of a prefab for a copy that is not as large
 *
 * @param data - The widths of the glyphs in force
 * @param screen - The target screen, in pixels
 * @returns What scales them
 */
export function createScaler(data: IFontData, screen: ISize): TScaler {
  const unit = getUnitSize(screen);
  let read: TNullable<readonly [textdraws: ReadonlyArray<ITextDraw>, scaled: ReadonlyArray<IScaled>]> = null;

  return (textdraws, stretch) => {
    const toAxis = ({ factor, from, to }: IAxisStretch, size: number): IAxisScale => ({ from: from * size, to: to * size, factor });
    const scale: IScale = { x: toAxis(stretch.x, unit.x), y: toAxis(stretch.y, unit.y) };

    // Every copy is made of the very same TextDraws, which are laid out for the first of them alone.
    if (read?.[0] !== textdraws) {
      const layout = createLayouter().layout(textdraws, new Set(), data, screen);

      read = [textdraws, textdraws.map(textdraw => readScaled(textdraw, layout))];
    }

    return read[1].map(scaled => scaleTextDraw(scaled, scale, { data, screen, step: null }));
  };
}

/**
 * @description
 * Note on the copies of prefabs and on what is ready-made that they were scaled whole, once their TextDraws are: the ones go on following their prefabs at that size,
 * and the other is laid out anew, with its corners as round as they were
 *
 * @param document - The document, with the TextDraws scaled
 * @param ids - The ids of the TextDraws that were scaled
 * @param scale - How they were, in world units
 * @param screen - The target screen, in pixels
 * @returns The document, which is the very one it was when no copy was
 */
export function noteScaled(document: IDocument, ids: ReadonlyArray<string>, scale: IScale, screen: ISize): IDocument {
  const unit = getUnitSize(screen);
  const toAxis = (axis: IScale["x"], size: number): IScale["x"] => axis === null ? null : { from: axis.from / size, to: axis.to / size, factor: axis.factor };

  const stretch = { x: toAxis(scale.x, unit.x), y: toAxis(scale.y, unit.y) };
  const { locked } = useDocumentStore.getState();

  return stretchPieces(stretchCopies(document, ids, stretch), ids, stretch, id => locked.has(id));
}
