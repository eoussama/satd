import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { TFrameKey } from "../types/frame-field.type.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { EHandle, roundToStep } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { placeParts } from "../arrange/arrange.helper.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { tidyRect } from "../move/snapping.helper.ts";
import { areRings } from "../piece/read.helper.ts";
import { noteScaled } from "../prefab/scale.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { readScaled, scaleTextDraw, settleGroup, toScale } from "../resize/scale.helper.ts";
import { getJointBounds, listFraming } from "../textdraw/joint.helper.ts";
import { getUnitSize, worldToCanvasRect } from "../view/units.helper.ts";



/*
 * The frame around what is selected, as four numbers: where it starts and how large it is, in canvas units. They are those of a group,
 * in place of the positions and the sizes of all that is in it. Setting where it starts moves everything as far, and setting how large it is
 * scales everything, as dragging the handles of the frame does.
 * What is locked has no part in it, as on the canvas, unless all of it is.
 */

/**
 * @description
 * How finely the numbers of a frame are told, in canvas units: it is worked out from what is drawn, and means no more than this
 */
const FRAME_STEP = 0.01;

/**
 * @description
 * A frame with what is in it, as it was when a change of it began
 */
export interface IFrameHeld {

  /**
   * @description
   * The TextDraws that go with it
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The layout of the document then
   */
  readonly layout: IScreenLayout;

  /**
   * @description
   * The frame, in world units
   */
  readonly rect: IRect;
}

/**
 * @description
 * The frame that was read last, with what it was read of. Each of its numbers asks for it, at every move of a drag.
 */
let known: TNullable<{ readonly selected: ReadonlyArray<ITextDraw>; readonly hidden: ReadonlySet<string>; readonly locked: ReadonlySet<string>; readonly groups: ReadonlyArray<IGroup>; readonly layout: IScreenLayout; readonly held: TNullable<IFrameHeld> }> = null;

/**
 * @description
 * Read the frame around what is selected, with what goes with it
 *
 * @param state - The state of the document, that of the store unless given
 * @returns The frame, or null when nothing is selected
 */
export function readFrame(state: Pick<IDocumentState, "hidden" | "history" | "locked" | "selection"> = useDocumentStore.getState()): TNullable<IFrameHeld> {
  const { hidden, locked } = state;
  const { groups } = state.history.present.state;
  const selected = getSelectedTextDraws(state);
  const layout = readScreenLayout();

  if (known === null || known.groups !== groups || known.selected !== selected || known.hidden !== hidden || known.locked !== locked || known.layout !== layout) {
    known = { selected, hidden, locked, groups, layout, held: measureFrame(selected, hidden, locked, groups, layout) };
  }

  return known.held;
}

/**
 * @description
 * Find the frame around some TextDraws, with those that go with it
 *
 * @param selected - The TextDraws
 * @param hidden - The ids of the ones that are hidden in the editor
 * @param locked - The ids of the ones that are locked there
 * @param groups - The groups of the document
 * @param layout - The layout of the document on the target screen
 * @returns The frame, or null when there are none
 */
function measureFrame(selected: ReadonlyArray<ITextDraw>, hidden: ReadonlySet<string>, locked: ReadonlySet<string>, groups: ReadonlyArray<IGroup>, layout: IScreenLayout): TNullable<IFrameHeld> {
  const free = locked.size === 0 ? selected : selected.filter(({ id }) => !locked.has(id));
  const textdraws = free.length === 0 ? selected : free;
  const shown = hidden.size === 0 ? textdraws : textdraws.filter(({ id }) => !hidden.has(id));
  const bounds = getJointBounds(shown.length === 0 ? textdraws : shown, layout, groups);

  return bounds === null ? null : { textdraws, layout, rect: tidyRect(bounds) };
}

/**
 * @description
 * Read the numbers of a frame
 *
 * @param held - The frame
 * @returns The numbers, in canvas units
 */
export function getFrameNumbers(held: IFrameHeld): Readonly<Record<TFrameKey, number>> {
  const tell = (value: number): number => Number(roundToStep(value, FRAME_STEP).toFixed(2));
  const { height, width, x, y } = worldToCanvasRect(held.rect, held.layout.screen);

  return { x: tell(x), y: tell(y), width: tell(width), height: tell(height) };
}

/**
 * @description
 * Give a frame other numbers, and have what is in it go with it: a place moves all of it, and a size scales all of it from where the frame starts
 *
 * @param document - The document, in which what is in the frame is as it was when the frame was read
 * @param held - The frame
 * @param numbers - The numbers that change, in canvas units: those of the place or those of the size.
 * A size is no smaller than something can be made on the canvas.
 * @returns The document after that, or the same document when nothing changes
 */
export function setFrame(document: IDocument, held: IFrameHeld, numbers: Partial<Record<TFrameKey, number>>): IDocument {
  const { layout, rect, textdraws } = held;
  const { data, screen } = layout;
  const unit = getUnitSize(screen);
  const known = getFrameNumbers(held);
  // One that is set to what it is stays as it is, down to what is not told of it.
  const to = (key: TFrameKey, scale: number): number => numbers[key] === undefined || numbers[key] === known[key] ? rect[key] : numbers[key] * scale;
  const next = { x: to("x", unit.x), y: to("y", unit.y), width: to("width", unit.x), height: to("height", unit.y) };

  if (next.x !== rect.x || next.y !== rect.y) {
    return placeParts(document, [textdraws], [rect], [next], screen);
  }

  if (next.width === rect.width && next.height === rect.height) {
    return document;
  }

  // A ring is as wide as it is high whichever of the two is set.
  const isWidth = next.width !== rect.width;
  const ratio = areRings(document, textdraws) ? isWidth ? next.width / rect.width : next.height / rect.height : null;
  const wanted = ratio === null ? next : { ...next, width: rect.width * ratio, height: rect.height * ratio };
  const context = { data, screen, step: null };
  const scaled = new Map(textdraws.map(textdraw => [textdraw.id, readScaled(textdraw, layout)]));
  const change = { handle: EHandle.BOTTOM_RIGHT, rect: wanted, keepRatio: false, fromCenter: false, caught: { x: false, y: false } };
  const scale = toScale(listFraming(textdraws, document.groups).flatMap(({ id }) => scaled.get(id) ?? []), rect, settleGroup(rect, change, { x: 0, y: 0 }, context));

  const ids = [...scaled.keys()];

  return noteScaled(editTextDraws(document, ids, (textdraw) => {
    const before = scaled.get(textdraw.id);

    return before === undefined ? textdraw : scaleTextDraw(before, scale, context);
  }), ids, scale, screen);
}

/**
 * @description
 * Give the frame around what is selected other numbers, as one step
 *
 * @param action - What the step is called
 * @param numbers - The numbers that change, those of the place or those of the size
 * @param mergeKey - What tells the steps of one burst from others, none unless given
 */
export function changeFrame(action: string, numbers: Partial<Record<TFrameKey, number>>, mergeKey: TNullable<string> = null): void {
  const held = readFrame();

  if (held !== null) {
    useDocumentStore.getState().change(action, document => setFrame(document, held, numbers), mergeKey);
  }
}
