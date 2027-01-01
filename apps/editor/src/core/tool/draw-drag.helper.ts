import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IAxisFlags } from "../types/resize.type.ts";
import type { IToolDrag } from "../types/tool.type.ts";
import type { IDrawing } from "./drawing.helper.ts";

import { t } from "@satd/language";
import { CANVAS_HEIGHT, CANVAS_WIDTH, isTextFont } from "@satd/model";
import { roundToStep } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { KINDS } from "../consts/kind.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { readEntered } from "../group/entered.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { putTextDraw, stretchTextDraw } from "../resize/draw.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { catchCorner, createDrawing } from "./drawing.helper.ts";
import { dressPicked } from "./picked.helper.ts";
import { describeDrawn } from "./readout.helper.ts";
import { createSnapping, readStep } from "./subject.helper.ts";



/**
 * @description
 * Caught on something on both axes, or held where it is as if it were: no number is rounded for the sake of reading well
 */
const HELD: IAxisFlags = { x: true, y: true };

/**
 * @description
 * How wide a text has to be drawn for its lines to wrap there, as a part of how high its letters are.
 * In less than that not one letter has room, and each word would be put on a line of its own.
 */
const ROOM_SHARE = 0.5;

/**
 * @description
 * Make the TextDraw a tool draws, as one of its kind starts, with what was picked last for it, in the middle of the canvas until it is known where it goes
 *
 * @param kind - The kind
 * @returns The TextDraw, which the document does not hold yet
 */
function createDrawn(kind: TTextDrawKind): ITextDraw {
  const { scope } = useSettingsStore.getState().settings.editor;
  const { history } = useDocumentStore.getState();

  return dressPicked(kind)(createNewTextDraw(history.present.state, readScreenLayout(), kind, { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 }, scope));
}

/**
 * @description
 * Tell what the step is called that draws a TextDraw of a kind
 *
 * @param kind - The kind
 * @returns The name of the step
 */
function toLabel(kind: TTextDrawKind): string {
  return t("common.addKind", { kind: KINDS[kind].title });
}

/**
 * @description
 * Make what a drag has drawn: the TextDraw of the rectangle, with numbers that read well where its edges caught on nothing.
 * A square is as wide as it is high on the target screen, where a unit is not. Its width is what is rounded, and its height follows.
 * One that caught on something is as large as that has it, and its place reads well on the axis it caught on nothing.
 *
 * @param created - The TextDraw, as one of its kind starts
 * @param drawing - The rectangle, with what its edges caught on
 * @param isSquare - Whether a square is drawn
 * @returns The TextDraw, where it is drawn and as large
 */
function fitDrawing(created: ITextDraw, drawing: IDrawing, isSquare: boolean): ITextDraw {
  const { rect, near, far } = drawing;
  const layout = readScreenLayout();
  const step = readStep();
  const isHeld = [near, far].some(caught => caught.x || caught.y);
  const put = putTextDraw(created, rect, isSquare ? { x: near.x || far.x, y: near.y || far.y } : near, layout, step);
  const frame = getResizeFrame(put, layout);

  if (frame === null || (isTextFont(put.font) && !put.useBox && rect.width < frame.rect.height * ROOM_SHARE)) {
    return put;
  }

  if (isSquare) {
    const unit = getUnitSize(layout.screen).x;
    const side = step === null || isHeld ? rect.width : roundToStep(rect.width / unit, step) * unit;
    const { x, y } = getFrameRect(frame);

    return stretchTextDraw(put, { x: x + side, y: y + side }, HELD, layout, step);
  }

  return stretchTextDraw(put, { x: rect.x + rect.width, y: rect.y + rect.height }, far, layout, step);
}

/**
 * @description
 * Begin to draw a new TextDraw with the pointer. It is one gesture, which becomes one step, and the TextDraw is what is selected.
 * It goes into the group that was gone into as the drag begins, over what is in there.
 * What is seen of it fills the rectangle from where the pointer went down to where it is: a box with the pixels the game adds around it,
 * and a text with its lines as wide as that and its letters as large as they start.
 *
 * - Where the drag begins and the edges it drags catch on what is near, as the settings have it. With Control or Command held they catch on nothing.
 * - With Shift held a box, a sprite and a model preview are square on the target screen, which is how a model and most textures are not stretched.
 * - With Alt held the drag began in the middle of what is drawn.
 * - For as long as the pointer is where it went down, it is one of the usual size that shows.
 *
 * @param start - Where the pointer went down, in world units
 * @param kind - The kind of TextDraw to draw
 * @returns The drag
 */
export function createDrawDrag(start: IPoint, kind: TTextDrawKind): IToolDrag {
  const created = createDrawn(kind);
  const group = readEntered();

  forgetTraces([created.id]);

  return createDrawing(start, {
    label: toLabel(kind),
    isText: kind === ETextDrawKind.TEXT,
    isRound: false,
    read: createSnapping(new Set([created.id])),

    put(from, drawing, isSquare) {
      const layout = readScreenLayout();
      const drawn = drawing === null ? putTextDraw(created, from.point, from.caught, layout, readStep()) : fitDrawing(created, drawing, isSquare);

      useDocumentStore.getState().updateGesture(document => addTextDraw(document, drawn, group), [drawn.id]);

      const frame = getResizeFrame(drawn, readScreenLayout());

      return { rect: frame === null ? null : getFrameRect(frame), readout: describeDrawn(drawn, readScreenLayout()) };
    },
  });
}

/**
 * @description
 * Put a new TextDraw of the usual size where the pointer clicked, as one step, and select it: the corner a drag would have begun with.
 * It goes into the group that was gone into.
 *
 * @param point - Where it clicked, in world units
 * @param kind - The kind of TextDraw
 * @param isFree - Whether it catches on nothing, as it does with Control or Command held
 */
export function placeTextDraw(point: IPoint, kind: TTextDrawKind, isFree: boolean): void {
  const created = createDrawn(kind);
  const from = catchCorner(point, isFree ? null : createSnapping(new Set())());
  const placed = putTextDraw(created, from.point, from.caught, readScreenLayout(), readStep());
  const group = readEntered();

  forgetTraces([placed.id]);
  useDocumentStore.getState().change(toLabel(kind), document => addTextDraw(document, placed, group), null, [placed.id]);
}
