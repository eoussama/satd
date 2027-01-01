import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { ITextPress, ITypingField, TTextRange } from "../types/typing.type.ts";

import { screenToWorld, worldToScreenRect } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { CLICK_SLOP } from "../consts/stage.const.ts";
import { NEXT_CLICK_TIME, TYPING_SLACK } from "../consts/typing.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { isMenuPress } from "../utils/press.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { findCaret, readShownText } from "./caret.helper.ts";
import { findWord, leaveCode } from "./move.helper.ts";
import { findLetterAt, findPlaceAt } from "./place.helper.ts";
import { readShownDocument } from "./shown.helper.ts";



/**
 * @description
 * A press that selects as it goes on
 */
interface ISelecting {

  /**
   * @description
   * The pointer that pressed
   */
  readonly pointer: number;

  /**
   * @description
   * What it selected as it went down, which stays selected
   */
  readonly anchor: TTextRange;

  /**
   * @description
   * How many times in a row it was pressed there: once selects by letters, twice by words, and three times all there is
   */
  readonly count: number;
}

/**
 * @description
 * The middle button, as the browser numbers it, which pans
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * Take what the pointer does in the text that is typed on the canvas, as a field takes it: a click puts the caret at the nearest place, a drag selects,
 * Shift goes on from where the selecting began, two clicks take a word and three the whole. A right click has the menu of a field.
 * Nothing of it moves the focus.
 *
 * @param field - The field behind the text
 * @param canvas - The stage
 * @returns What the pointer does
 */
export function createTextPress(field: ITypingField, canvas: HTMLElement): ITextPress {
  const listening = new AbortController();
  let selecting: TNullable<ISelecting> = null;
  let last: TNullable<{ readonly place: IPoint; readonly time: number; readonly count: number }> = null;

  /**
   * @description
   * Find where something happened on the stage
   *
   * @param event - The event
   * @returns The place, in CSS pixels from the corner of the stage
   */
  const locate = (event: MouseEvent): IPoint => {
    const bounds = canvas.getBoundingClientRect();

    return { x: event.clientX - bounds.x, y: event.clientY - bounds.y };
  };

  const isOver = (place: IPoint): boolean => {
    const { typed } = useTypingStore.getState();
    const { camera, options } = useViewStore.getState();
    const layout = readScreenLayout();
    const textdraw = readShownDocument().textdraws.find(({ id }) => id === typed?.id);
    const caret = findCaret();

    if (textdraw === undefined || caret === null || isUnderRuler(place, options)) {
      return false;
    }

    // What is ready-made is selected as one, and the frame that shows is its own. The room its words have beside them is seen nowhere, and a press there is for all of it.
    const frame = useDocumentStore.getState().selectedGroups.length > 0 ? null : getResizeFrame(textdraw, layout);
    const rects = [getTextDrawBounds(textdraw, layout), ...frame === null ? [] : [getFrameRect(frame)]].map(rect => worldToScreenRect(camera, rect));

    return [...rects, caret].some(({ height, width, x, y }) => {
      return place.x >= x - TYPING_SLACK && place.y >= y - TYPING_SLACK && place.x <= x + width + TYPING_SLACK && place.y <= y + height + TYPING_SLACK;
    });
  };

  /**
   * @description
   * Find what a press takes somewhere
   *
   * @param place - Where, in CSS pixels from the corner of the stage
   * @param count - How many times in a row it was pressed there
   * @returns A place of the text, a word, or all of it
   */
  const find = (place: IPoint, count: number): TTextRange => {
    const { typed } = useTypingStore.getState();
    const shown = readShownText();

    if (typed === null || shown === null) {
      return [0, 0];
    }

    const point = screenToWorld(useViewStore.getState().camera, place);
    const letter = count === 2 ? findLetterAt(shown, point) : null;
    const at = leaveCode(typed.codes, findPlaceAt(shown, point), false);

    return count === 3 ? [0, typed.text.length] : letter === null ? [at, at] : findWord(typed, letter);
  };

  const press = (event: PointerEvent, place: IPoint): boolean => {
    const { typed } = useTypingStore.getState();

    if (typed === null || selecting !== null || !isOver(place)) {
      return false;
    }

    const isAgain = last !== null && event.timeStamp - last.time < NEXT_CLICK_TIME && Math.hypot(place.x - last.place.x, place.y - last.place.y) < CLICK_SLOP;
    const count = isAgain && last !== null ? last.count % 3 + 1 : 1;
    const found = find(place, event.shiftKey ? 1 : count);
    const start = typed.isBackward ? typed.end : typed.start;
    const anchor: TTextRange = event.shiftKey ? [start, start] : found;

    last = { place, time: event.timeStamp, count };
    selecting = { pointer: event.pointerId, anchor, count: event.shiftKey ? 1 : count };
    canvas.setPointerCapture(event.pointerId);
    field.select(Math.min(anchor[0], found[0]), Math.max(anchor[1], found[1]), found[0] < anchor[0]);

    return true;
  };

  /**
   * @description
   * Select up to where the pointer went
   *
   * @param event - The pointer moving
   */
  const onMove = (event: PointerEvent): void => {
    if (selecting?.pointer === event.pointerId) {
      const { anchor, count } = selecting;
      const [start, end] = find(locate(event), count);

      field.select(Math.min(anchor[0], start), Math.max(anchor[1], end), start < anchor[0]);
    }
  };

  /**
   * @description
   * Let go of a press that came to its end
   *
   * @param event - The pointer going up, or being taken away
   */
  const onRelease = (event: PointerEvent): void => {
    if (selecting?.pointer === event.pointerId) {
      selecting = null;
    }
  };

  /**
   * @description
   * Keep the focus where it is as the text is pressed, and as the canvas is moved: a browser gives it to what is under the button otherwise
   *
   * @param event - The button going down
   */
  const onButton = (event: MouseEvent): void => {
    if (selecting !== null || event.button === MIDDLE_BUTTON || useViewStore.getState().hand || isOver(locate(event))) {
      event.preventDefault();
    }
  };

  /**
   * @description
   * Have the field lie under a press that asks for a menu
   *
   * @param event - The pointer going down, before anything else hears of it
   */
  const onMenuPress = (event: PointerEvent): void => {
    const place = locate(event);

    if (isMenuPress(event) && isOver(place)) {
      field.lend(place);
    }
  };

  canvas.addEventListener("pointerdown", onMenuPress, { signal: listening.signal, capture: true });
  canvas.addEventListener("pointermove", onMove, { signal: listening.signal });
  canvas.addEventListener("pointerup", onRelease, { signal: listening.signal });
  canvas.addEventListener("pointercancel", onRelease, { signal: listening.signal });
  canvas.addEventListener("mousedown", onButton, { signal: listening.signal });

  return {
    press,
    isOver,
    isSelecting: () => selecting !== null,

    release(): void {
      selecting = null;
    },

    dispose(): void {
      listening.abort();
    },
  };
}
