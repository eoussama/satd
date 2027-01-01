import type { IVector2, TPieceKind } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { ICorner, IDrawing } from "../tool/drawing.helper.ts";
import type { IAxisFlags } from "../types/resize.type.ts";
import type { IToolDrag } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { EPieceKind } from "@satd/model";
import { createPiece, getUsualSize } from "@satd/piece";
import { createPieceContent } from "@satd/prefab";
import { roundToStep } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_TOLERANCE, RESIZE_MIN } from "../consts/drag.const.ts";
import { PIECE_TITLES } from "../consts/piece.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { readEntered } from "../group/entered.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
import { catchCorner, createDrawing } from "../tool/drawing.helper.ts";
import { describeScale } from "../tool/readout.helper.ts";
import { createSnapping, readStep } from "../tool/subject.helper.ts";
import { getCanvasCenter } from "../view/camera.helper.ts";
import { getUnitSize, worldToCanvas } from "../view/units.helper.ts";



/**
 * @description
 * The frame of something ready-made, in canvas units
 */
interface IFrame {

  /**
   * @description
   * Where it starts
   */
  readonly place: IVector2;

  /**
   * @description
   * How large it is
   */
  readonly size: IVector2;
}

/**
 * @description
 * Tell what the step is called that puts something ready-made on the canvas
 *
 * @param kind - What it is
 * @returns The words, such as "Add rounded button"
 */
function toLabel(kind: TPieceKind): string {
  return t("common.addKind", { kind: PIECE_TITLES[kind] });
}

/**
 * @description
 * Bring a number to the step of the settings, or to as few decimals as nobody sees the difference of where it caught on something
 *
 * @param value - The number, in canvas units
 * @param axis - The axis it is on
 * @param isCaught - Whether it caught on something, and stays right on that
 * @returns The number
 */
function settle(value: number, axis: keyof IPoint, isCaught: boolean): number {
  const step = readStep();

  return step === null || isCaught ? toNeat(value, DRAG_TOLERANCE / getUnitSize(useViewStore.getState().screen)[axis]) : roundToStep(value, step);
}

/**
 * @description
 * Tell the frame of what was drawn. Both of its edges are on round numbers, unless one caught on something, and then how large it is says a round one.
 * A square one is as high as its width has it on the target screen.
 *
 * @param drawing - What a drag has drawn
 * @param isSquare - Whether it is as wide as it is high on the target screen
 * @returns The frame
 */
function toFrame(drawing: IDrawing, isSquare: boolean): IFrame {
  const { far, near, rect } = drawing;
  const unit = getUnitSize(useViewStore.getState().screen);
  const isHeld = [near, far].some((caught: IAxisFlags) => caught.x || caught.y);

  /**
   * @description
   * Tell where the frame starts along an axis, and how far it goes
   *
   * @param axis - The axis
   * @param length - How far the rectangle goes, in world units
   * @returns The two numbers
   */
  const read = (axis: keyof IPoint, length: number): readonly [start: number, size: number] => {
    const [start, size] = [rect[axis] / unit[axis], length / unit[axis]];
    const from = settle(start, axis, near[axis]);
    const to = near[axis] && !far[axis] ? from + settle(size, axis, false) : settle(start + size, axis, far[axis]);

    return [from, Math.max(RESIZE_MIN / unit[axis], settle(to - from, axis, true))];
  };

  const [x, width] = read("x", rect.width);
  const [y, height] = read("y", rect.height);

  if (isSquare) {
    const side = Math.max(RESIZE_MIN / unit.x, settle(rect.width / unit.x, "x", isHeld));

    return { place: { x, y }, size: { x: side, y: side * unit.x / unit.y } };
  }

  return { place: { x, y }, size: { x: width, y: height } };
}

/**
 * @description
 * Put something ready-made into the project that is on, as it is now: a group in the one that was gone into, over what is in there, with names and ids that are free.
 * It is made for the target screen, and its TextDraws for whom the settings have new ones made for: the server, or each player.
 *
 * @param kind - What it is
 * @returns Puts it there with a frame, and tells the document with it, and the ids of what was put
 */
function createInsertion(kind: TPieceKind): (frame: IFrame) => ReturnType<typeof insertTextDraws> {
  const { scope } = useSettingsStore.getState().settings.editor;
  const { screen } = useViewStore.getState();
  const into = readEntered(1);
  const { state } = useDocumentStore.getState().history.present;

  return ({ place, size }) => {
    const { groups, textdraws } = createPieceContent(createPiece(kind, place, size, screen), PIECE_TITLES[kind], scope);

    return insertTextDraws(state, textdraws, groups, into);
  };
}

/**
 * @description
 * Tell the frame of one of the usual size that starts where a press began
 *
 * @param kind - What it is
 * @param from - Where the press began
 * @returns The frame
 */
function toUsualFrame(kind: TPieceKind, from: ICorner): IFrame {
  const { screen } = useViewStore.getState();
  const { x, y } = worldToCanvas(from.point, screen);

  return { place: { x: settle(x, "x", from.caught.x), y: settle(y, "y", from.caught.y) }, size: getUsualSize(kind, screen) };
}

/**
 * @description
 * Begin to draw something ready-made with the pointer, as a box is drawn. It is one gesture, which becomes one step, and it is selected as one.
 * A ring is always as wide as it is high, and so is what shows of it.
 *
 * @param kind - What to draw
 * @param start - Where the pointer went down, in world units
 * @returns The drag
 */
export function createPieceDrag(kind: TPieceKind, start: IPoint): IToolDrag {
  const insert = createInsertion(kind);

  forgetTraces(insert({ place: { x: 0, y: 0 }, size: getUsualSize(kind, useViewStore.getState().screen) })[1]);

  return createDrawing(start, {
    label: toLabel(kind),
    isText: false,
    isRound: kind === EPieceKind.RADIAL,
    read: createSnapping(new Set()),

    put(from, drawing, isSquare) {
      const { place, size } = drawing === null ? toUsualFrame(kind, from) : toFrame(drawing, isSquare);
      const unit = getUnitSize(useViewStore.getState().screen);
      const [next, ids, groups] = insert({ place, size });

      useDocumentStore.getState().updateGesture(() => next, ids, groups);

      return {
        rect: { x: place.x * unit.x, y: place.y * unit.y, width: size.x * unit.x, height: size.y * unit.y },
        readout: describeScale({ width: size.x, height: size.y }),
      };
    },
  });
}

/**
 * @description
 * Put something ready-made of the usual size where the pointer clicked, as one step, and select it: the corner a drag would have begun with
 *
 * @param kind - What to put
 * @param point - The place, in world units
 * @param isFree - Whether Control or Command is held, and it catches on nothing
 */
export function placePiece(kind: TPieceKind, point: IPoint, isFree: boolean): void {
  const from = catchCorner(point, isFree ? null : createSnapping(new Set())());
  const [next, ids, groups] = createInsertion(kind)(toUsualFrame(kind, from));

  forgetTraces(ids);
  useDocumentStore.getState().change(toLabel(kind), () => next, null, ids, groups);
}

/**
 * @description
 * Put something ready-made on the canvas in the middle of what the camera shows, as one step, and select it. From the menu of the canvas it goes where that was opened.
 * It never lies right on what is there: each that is put there without looking elsewhere is a little down and to the right.
 * A tool that is taken up is put down with that.
 *
 * @param kind - What to put
 */
export function addPiece(kind: TPieceKind): void {
  const { change, history } = useDocumentStore.getState();
  const { camera, options, screen, stage } = useViewStore.getState();
  const { menu, take } = useToolStore.getState();
  const size = getUsualSize(kind, screen);
  const middle = menu === null ? getCanvasCenter(camera, stage, screen, options) : worldToCanvas(screenToWorld(camera, menu), screen);
  const place = { x: settle(middle.x - size.x / 2, "x", false), y: settle(middle.y - size.y / 2, "y", false) };
  const free = findFreeOffset(history.present.state.groups.flatMap(({ piece }) => piece === undefined ? [] : [piece.place]), [place], 0);
  const [next, ids, groups] = createInsertion(kind)({ place: { x: place.x + free.x, y: place.y + free.y }, size });

  take(null);
  forgetTraces(ids);
  change(toLabel(kind), () => next, null, ids, groups);
}
