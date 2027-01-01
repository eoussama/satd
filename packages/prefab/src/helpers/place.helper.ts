import type { ICopy, IDocument, IGroup, ITextDraw, IVector2 } from "@satd/model";

import type { IAxisStretch, IPrefab, IStretch, TScaler } from "../types/index.ts";

import { DEFAULT_TEXTDRAW, EAlignment, isTextFont, isTextSizePlace, moveTextDraw, toFloat32 } from "@satd/model";

import { PLACE_DECIMALS } from "../consts/index.ts";
import { isCopy, readParts } from "./copy.helper.ts";



/**
 * @description
 * Hold a number of a TextDraw that was worked out, without the noise floats leave
 *
 * @param value - The number
 * @returns The 32-bit float it is held as
 */
export function tidyNumber(value: number): number {
  return toFloat32(Number(value.toFixed(PLACE_DECIMALS)));
}

/**
 * @description
 * Move a TextDraw, and leave no noise of floats in where it lands
 *
 * @param textdraw - The TextDraw
 * @param offset - How far, in canvas units
 * @returns The TextDraw there, or the very one it was when it goes nowhere
 */
export function shiftPart(textdraw: ITextDraw, offset: IVector2): ITextDraw {
  const { position } = textdraw;
  const shift = (from: number, by: number): number => by === 0 ? 0 : tidyNumber(from + by) - from;

  return offset.x === 0 && offset.y === 0 ? textdraw : moveTextDraw(textdraw, { x: shift(position.x, offset.x), y: shift(position.y, offset.y) });
}

/**
 * @description
 * Have copies of prefabs, and what is ready-made, stand elsewhere, as those do that come with TextDraws that are put elsewhere
 *
 * @param groups - The groups
 * @param offset - How far their TextDraws are moved, in canvas units
 * @returns The groups, where each that says where it stands says where that is now
 */
export function shiftCopies(groups: ReadonlyArray<IGroup>, offset: IVector2): ReadonlyArray<IGroup> {
  const shift = ({ x, y }: IVector2): IVector2 => ({ x: tidyNumber(x + offset.x), y: tidyNumber(y + offset.y) });

  return groups.map(({ copy, piece, ...group }) => ({
    ...group,
    ...copy === undefined ? null : { copy: { ...copy, place: shift(copy.place) } },
    ...piece === undefined ? null : { piece: { ...piece, place: shift(piece.place) } },
  }));
}

/**
 * @description
 * Scale a place on an axis
 *
 * @param value - The place, in canvas units
 * @param stretch - How places are scaled there
 * @returns Where it goes
 */
export function stretchPlace(value: number, stretch: IAxisStretch): number {
  return stretch.to + (value - stretch.from) * stretch.factor;
}

/**
 * @description
 * Note on copies that they were scaled as a whole, once their TextDraws were. A copy of which only some parts were scaled is as large as it was,
 * and has those parts as its own.
 *
 * @param document - The document, with the TextDraws scaled
 * @param ids - The ids of the TextDraws that were scaled
 * @param stretch - How they were
 * @returns The document, which is the very one it was when no copy was scaled whole
 */
export function stretchCopies(document: IDocument, ids: ReadonlyArray<string>, stretch: IStretch): IDocument {
  const scaled = new Set(ids);
  const whole = new Set(Array.from(readParts(document)).filter(([, { textdraws }]) => [...textdraws.values()].every(({ id }) => scaled.has(id))).map(([id]) => id));
  const on = (axis: "x" | "y", { place, scale }: ICopy): readonly [place: number, scale: number] => {
    const along = stretch[axis];

    return along === null ? [place[axis], scale[axis]] : [tidyNumber(stretchPlace(place[axis], along)), toFloat32(scale[axis] * along.factor)];
  };

  return whole.size === 0 || (stretch.x === null && stretch.y === null)
    ? document
    : {
        ...document,
        groups: document.groups.map((group) => {
          if (!isCopy(group) || !whole.has(group.id)) {
            return group;
          }

          const [[x, across], [y, down]] = [on("x", group.copy), on("y", group.copy)];

          return { ...group, copy: { ...group.copy, place: { x, y }, scale: { x: across, y: down } } };
        }),
      };
}

/**
 * @description
 * Scale the numbers of TextDraws alone, with no regard to what the game draws around them, which it never scales
 *
 * @param textdraws - The TextDraws
 * @param stretch - How they are scaled
 * @returns The TextDraws, in the same order
 */
export const scaleNumbers: TScaler = (textdraws, stretch) => textdraws.map((textdraw) => {
  const { alignment, font, letterSize, position, textSize } = textdraw;
  const [across, down] = [stretch.x.factor, stretch.y.factor];
  const [isText, isCentered] = [isTextFont(font), alignment === EAlignment.CENTER];
  const initial = DEFAULT_TEXTDRAW.textSize;

  // The size of centered text is told the other way around: how high a click on it lands, and how wide it is.
  const [width, height] = isText && isCentered ? [down, across] : [across, down];
  const isUnset = (value: number, start: number): boolean => isText && value === start;

  return {
    ...textdraw,
    position: { x: tidyNumber(stretchPlace(position.x, stretch.x)), y: tidyNumber(stretchPlace(position.y, stretch.y)) },
    letterSize: isText ? { x: tidyNumber(letterSize.x * across), y: tidyNumber(letterSize.y * down) } : letterSize,
    textSize: {
      x: isUnset(textSize.x, initial.x) ? textSize.x : tidyNumber(isTextSizePlace(font, alignment) ? stretchPlace(textSize.x, stretch.x) : textSize.x * width),
      y: isUnset(textSize.y, initial.y) ? textSize.y : tidyNumber(textSize.y * height),
    },
  };
});

/**
 * @description
 * Tell how a prefab is scaled to a copy of it
 *
 * @param prefab - The prefab
 * @param copy - What the group of the copy says
 * @returns How places are scaled on each axis
 */
export function toStretch(prefab: Pick<IPrefab, "origin">, copy: Pick<ICopy, "place" | "scale">): Readonly<Record<"x" | "y", IAxisStretch>> {
  const { origin } = prefab;
  const { place, scale } = copy;

  return { x: { from: origin.x, to: place.x, factor: scale.x }, y: { from: origin.y, to: place.y, factor: scale.y } };
}

/**
 * @description
 * Put the TextDraws of a prefab where those of a copy of it go, and as large
 *
 * @param prefab - The prefab
 * @param copy - The copy
 * @param scale - Scales them where the copy is larger or smaller
 * @returns The TextDraws of the prefab, in its order, each with everything else as the prefab has it
 */
export function placeParts(prefab: IPrefab, copy: Pick<ICopy, "place" | "scale">, scale: TScaler): ReadonlyArray<ITextDraw> {
  const { document: { textdraws }, origin } = prefab;
  const { place, scale: { x, y } } = copy;

  return x === 1 && y === 1
    ? textdraws.map(textdraw => shiftPart(textdraw, { x: place.x - origin.x, y: place.y - origin.y }))
    : scale(textdraws, toStretch(prefab, copy));
}
