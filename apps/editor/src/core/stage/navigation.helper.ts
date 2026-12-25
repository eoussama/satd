import type { TNullable } from "@eoussama/core";
import type { IPoint, TWheelMode } from "@satd/viewport";

import { toWheelPixels, toZoomFactor } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { takesKeys } from "../commands/shortcut.helper.ts";



/**
 * @description
 * The pinch of a trackpad as Safari tells of it, in events of its own that no other browser has
 */
interface IGestureEvent extends UIEvent {

  /**
   * @description
   * How far the fingers have spread since the pinch began, as a factor: above 1 apart, below 1 together
   */
  readonly scale: number;

  /**
   * @description
   * The x of the pointer in the window, in CSS pixels
   */
  readonly clientX: number;

  /**
   * @description
   * The y of the pointer in the window, in CSS pixels
   */
  readonly clientY: number;
}

/**
 * @description
 * The mouse button a browser numbers 0: the main one, the left for most
 */
const MAIN_BUTTON = 0;

/**
 * @description
 * The mouse button a browser numbers 1: the middle one, the wheel pressed
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * Find where an event happened in the window
 *
 * @param event - The event, which says where it happened
 * @param event.clientX - The x of that place, in CSS pixels
 * @param event.clientY - The y of that place, in CSS pixels
 * @returns The place, in CSS pixels from the window's top left corner
 */
function getPlace(event: { readonly clientX: number; readonly clientY: number }): IPoint {
  return { x: event.clientX, y: event.clientY };
}

/**
 * @description
 * Find how far apart two places are
 *
 * @param first - A place
 * @param second - Another place
 * @returns The distance between them
 */
function getDistance(first: IPoint, second: IPoint): number {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

/**
 * @description
 * Find the place halfway between two places
 *
 * @param first - A place
 * @param second - Another place
 * @returns The middle of the two
 */
function getMiddle(first: IPoint, second: IPoint): IPoint {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

/**
 * @description
 * Make the stage navigable, the way a design tool is, and tell the cursor store where the pointer is over it.
 * Every handler changes a store and nothing else: what is drawn follows on the next frame, and no component renders.
 *
 * - The wheel pans, sideways with Shift held. With Control or Command held, and for the pinch of a trackpad,
 *   it zooms around the pointer. Off the stage a pinch does nothing, and never zooms the interface.
 * - A drag with the middle button pans, and so does a drag with the main button while Space is held or the hand tool is on.
 *   The stage keeps the pointer for the whole drag, and shows a hand that is open before it and closed during it.
 *   Space held is the hand and nothing else: it does not press the button a click left the focus on.
 * - Two fingers pan and pinch at once, around the place between them. One finger pans while the hand tool is on.
 *
 * @param container - The stage
 * @returns Stops the listening
 */
export function attachNavigation(container: HTMLElement): () => void {
  // Where each finger and the pointer of a drag were last, in the window and not over the stage:
  // the stage can move in the window in the middle of a gesture, when a panel opens, and the pointer has not moved then.
  const touches = new Map<number, IPoint>();
  let drag: TNullable<{ readonly pointer: number; readonly from: IPoint }> = null;
  let hover: TNullable<IPoint> = null;
  let space = false;
  let tabbed = false;
  let pinch = 1;

  /**
   * @description
   * Find the place of the stage a place of the window is over, with the stage where it is now
   *
   * @param place - The place, in CSS pixels from the window's top left corner
   * @returns The same place, in CSS pixels from the stage's top left corner
   */
  const locate = (place: IPoint): IPoint => {
    const bounds = container.getBoundingClientRect();

    return { x: place.x - bounds.x, y: place.y - bounds.y };
  };

  /**
   * @description
   * Show the cursor that says what a drag would do: an open hand when it would pan, a closed one while it does
   */
  const refresh = (): void => {
    const ready = space || useViewStore.getState().hand;

    container.style.cursor = drag !== null ? "grabbing" : ready ? "grab" : "";
  };

  /**
   * @description
   * Pan or zoom with the wheel, and keep the page from doing either
   *
   * @param event - The turn of the wheel
   */
  const onWheel = (event: WheelEvent): void => {
    const { panBy, zoomBy } = useViewStore.getState();
    const mode = event.deltaMode as TWheelMode;

    event.preventDefault();

    if (event.ctrlKey || event.metaKey) {
      // A browser tells the pinch of a trackpad as a wheel with Control held, in finer steps than a wheel has.
      zoomBy(toZoomFactor(event.deltaY, mode, event.ctrlKey), locate(getPlace(event)));

      return;
    }

    const x = toWheelPixels(event.deltaX, mode);
    const y = toWheelPixels(event.deltaY, mode);

    // Shift turns a wheel that only goes up and down sideways, where the browser has not done so already.
    panBy(event.shiftKey && x === 0 ? { x: -y, y: 0 } : { x: -x, y: -y });
  };

  /**
   * @description
   * Keep a pinch, or a wheel turned with Control held, from zooming the whole interface when it happens off the stage:
   * over a panel or a bar it does nothing, where the browser would have made everything larger or smaller.
   * Over the stage it has zoomed the canvas by the time it is heard of here.
   *
   * @param event - The turn of the wheel, anywhere in the window
   */
  const onWindowWheel = (event: WheelEvent): void => {
    if (event.ctrlKey) {
      event.preventDefault();
    }
  };

  /**
   * @description
   * Begin a drag that pans, or take a finger down
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent): void => {
    const place = getPlace(event);

    if (event.pointerType === "touch") {
      touches.set(event.pointerId, place);
      container.setPointerCapture(event.pointerId);

      return;
    }

    const pans = event.button === MIDDLE_BUTTON || (event.button === MAIN_BUTTON && (space || useViewStore.getState().hand));

    if (pans && drag === null) {
      drag = { pointer: event.pointerId, from: place };
      container.setPointerCapture(event.pointerId);
      refresh();
    }
  };

  /**
   * @description
   * Move two fingers on: the canvas goes with the place between them, and zooms as they spread or close
   *
   * @param pointer - The finger that moved
   * @param place - Where it is now, in the window
   */
  const onPinch = (pointer: number, place: IPoint): void => {
    const [[firstId, first] = [], [, second] = []] = [...touches];

    if (first === undefined || second === undefined) {
      return;
    }

    const next = pointer === firstId ? [place, second] as const : [first, place] as const;
    const from = getMiddle(first, second);
    const to = getMiddle(...next);
    const spread = getDistance(first, second);
    const { panBy, zoomBy } = useViewStore.getState();

    panBy({ x: to.x - from.x, y: to.y - from.y });

    if (spread > 0) {
      zoomBy(getDistance(...next) / spread, locate(to));
    }
  };

  /**
   * @description
   * Follow the pointer: tell where it is, and pan with a drag or with fingers
   *
   * @param event - The pointer moving
   */
  const onPointerMove = (event: PointerEvent): void => {
    const place = getPlace(event);
    const touch = touches.get(event.pointerId);

    if (touch !== undefined) {
      if (touches.size === 2) {
        onPinch(event.pointerId, place);
      }
      else if (touches.size === 1 && useViewStore.getState().hand) {
        useViewStore.getState().panBy({ x: place.x - touch.x, y: place.y - touch.y });
      }

      touches.set(event.pointerId, place);

      return;
    }

    if (event.pointerType !== "touch") {
      hover = place;
      useCursorStore.getState().move(locate(place));
    }

    if (drag?.pointer === event.pointerId) {
      useViewStore.getState().panBy({ x: place.x - drag.from.x, y: place.y - drag.from.y });
      drag = { pointer: drag.pointer, from: place };
    }
  };

  /**
   * @description
   * End the drag of a pointer that went up or was taken away, or take its finger off
   *
   * @param event - The pointer going up, or being canceled
   */
  const onPointerEnd = (event: PointerEvent): void => {
    touches.delete(event.pointerId);

    if (drag?.pointer === event.pointerId) {
      drag = null;
      refresh();
    }
  };

  /**
   * @description
   * Forget where the pointer is once it has left the stage
   */
  const onPointerLeave = (): void => {
    hover = null;
    useCursorStore.getState().move(null);
  };

  /**
   * @description
   * Tell where the pointer is over the stage again, once the stage has moved or changed size under a pointer that has not moved:
   * no event tells of that. A pointer the stage is no longer under is forgotten.
   */
  const follow = (): void => {
    if (hover === null) {
      return;
    }

    const bounds = container.getBoundingClientRect();
    const place = { x: hover.x - bounds.x, y: hover.y - bounds.y };
    const over = place.x >= 0 && place.y >= 0 && place.x < bounds.width && place.y < bounds.height;

    hover = over ? hover : null;
    useCursorStore.getState().move(over ? place : null);
  };

  /**
   * @description
   * Keep the middle button from starting the browser's own scrolling, which a press of the wheel does on some systems
   *
   * @param event - The mouse button going down
   */
  const onMouseDown = (event: MouseEvent): void => {
    if (event.button === MIDDLE_BUTTON) {
      event.preventDefault();
    }
  };

  /**
   * @description
   * Take Space as the hand for as long as it is held, and keep the press from whatever has the focus.
   *
   * A click leaves the focus on the button that was clicked, and the space bar presses the button that has the focus:
   * held over the canvas after a click on Undo, it would undo again. So the press is the hand's, and only the hand's,
   * unless it is typed in a field, or the focus was brought to a control with the Tab key, by someone working
   * the interface from the keyboard, for whom the space bar is how that control is pressed.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    // Tab with Alt, Control or Command goes to another window or another tab, and moves no focus in this one.
    if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      tabbed = true;
    }

    if (event.code !== "Space" || takesKeys(event.target) || (tabbed && event.target !== document.body)) {
      return;
    }

    event.preventDefault();

    if (!event.repeat) {
      space = true;
      refresh();
    }
  };

  /**
   * @description
   * Let go of the hand when Space is released, and keep the release from whatever has the focus as its press was
   *
   * @param event - The key going up
   */
  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.code === "Space" && space) {
      event.preventDefault();
      space = false;
      refresh();
    }
  };

  /**
   * @description
   * Take a press of the pointer anywhere in the window as the end of working the interface from the keyboard:
   * the focus is where the pointer put it from here on
   */
  const onPress = (): void => {
    tabbed = false;
  };

  /**
   * @description
   * Let go of the hand when the window loses the keyboard, since the release of Space would go unheard
   */
  const onBlur = (): void => {
    space = false;
    refresh();
  };

  /**
   * @description
   * Begin a pinch as Safari tells of one, and keep it from zooming the page
   *
   * @param event - The pinch beginning
   */
  const onGestureStart = (event: Event): void => {
    event.preventDefault();
    pinch = 1;
  };

  /**
   * @description
   * Zoom around the pointer by as much as the fingers moved since the pinch was last heard of
   *
   * @param event - The pinch going on
   */
  const onGestureChange = (event: Event): void => {
    const gesture = event as IGestureEvent;

    event.preventDefault();
    useViewStore.getState().zoomBy(gesture.scale / pinch, locate(getPlace(gesture)));
    pinch = gesture.scale;
  };

  const unsubscribe = useViewStore.subscribe((state, previous) => {
    if (state.hand !== previous.hand) {
      refresh();
    }

    if (state.stage !== previous.stage) {
      follow();
    }
  });

  // The wheel has to be listened to actively: a passive listener cannot keep the page from scrolling or zooming.
  container.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("pointerdown", onPointerDown);
  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerup", onPointerEnd);
  container.addEventListener("pointercancel", onPointerEnd);
  container.addEventListener("pointerleave", onPointerLeave);
  container.addEventListener("mousedown", onMouseDown);
  container.addEventListener("gesturestart", onGestureStart);
  container.addEventListener("gesturechange", onGestureChange);
  window.addEventListener("wheel", onWindowWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  // Heard on the way down, before anything the pointer is pressed on can keep the press to itself.
  window.addEventListener("pointerdown", onPress, true);
  refresh();

  return () => {
    unsubscribe();
    container.removeEventListener("wheel", onWheel);
    container.removeEventListener("pointerdown", onPointerDown);
    container.removeEventListener("pointermove", onPointerMove);
    container.removeEventListener("pointerup", onPointerEnd);
    container.removeEventListener("pointercancel", onPointerEnd);
    container.removeEventListener("pointerleave", onPointerLeave);
    container.removeEventListener("mousedown", onMouseDown);
    container.removeEventListener("gesturestart", onGestureStart);
    container.removeEventListener("gesturechange", onGestureChange);
    window.removeEventListener("wheel", onWindowWheel);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("pointerdown", onPress, true);
    container.style.cursor = "";
    useCursorStore.getState().move(null);
  };
}
