import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { ICarried } from "../types/tool.type.ts";

import { screenToWorld } from "@satd/viewport";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { CARRY_THRESHOLD, GHOST_OFFSETS } from "../consts/tool.const.ts";
import { findCanvas } from "../utils/focus.ts";
import { isMainHeld, isMainPress } from "../utils/press.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { placeTextDraw } from "./draw-drag.helper.ts";
import { finishDrawing } from "./pointer.helper.ts";



/**
 * @description
 * Where the pointer is that carries something
 */
interface IPlace extends IPoint {

  /**
   * @description
   * Whether it is a finger, which covers what is under it
   */
  readonly isFinger: boolean;
}

/**
 * @description
 * Where the pointer was last that carries something
 */
let last: IPlace = { x: 0, y: 0, isFinger: false };

/**
 * @description
 * What says what is carried, which goes along with the pointer, or null while it does not show
 */
let ghost: TNullable<HTMLElement> = null;

/**
 * @description
 * Find the place of the stage under a place of the window: only where the canvas itself is, and nothing that lies over it
 *
 * @param point - The place, in CSS pixels of the window
 * @returns The place, in CSS pixels from the corner of the stage, or null where a click would put nothing on the canvas
 */
function findDrop(point: IPoint): TNullable<IPoint> {
  const canvas = findCanvas();
  const target = document.elementFromPoint(point.x, point.y);

  if (canvas === null || target === null || !canvas.contains(target)) {
    return null;
  }

  const { x, y } = canvas.getBoundingClientRect();
  const place = { x: point.x - x, y: point.y - y };

  return isUnderRuler(place, useViewStore.getState().options) ? null : place;
}

/**
 * @description
 * Put what says what is carried beside the pointer, and have it say whether something would be made there.
 * It is written straight on the page: nothing renders as the pointer moves.
 */
function moveGhost(): void {
  if (ghost !== null) {
    const { x, y } = last.isFinger ? GHOST_OFFSETS.finger : GHOST_OFFSETS.pointer;

    ghost.style.transform = `translate(${last.x + x}px, ${last.y + y}px)`;
    ghost.toggleAttribute("data-over", findDrop(last) !== null);
  }
}

/**
 * @description
 * Have an element go along with the pointer for as long as something is carried
 *
 * @param element - The element, or null where there is none
 * @returns Ends it
 */
export function followCarried(element: TNullable<HTMLElement>): () => void {
  ghost = element;
  moveGhost();

  return () => {
    ghost = null;
  };
}

/**
 * @description
 * Make what is let go of on the canvas, as a click there with its tool does: it catches on what is near, unless Control or Command is held,
 * it is one step, and a text takes what is typed next. What was carried out of a picker is what was picked last from then on.
 *
 * @param carried - What was carried
 * @param place - Where it is let go of, in CSS pixels from the corner of the stage
 * @param isFree - Whether it catches on nothing
 */
function drop(carried: ICarried, place: IPoint, isFree: boolean): void {
  const { openPicker, pick } = useToolStore.getState();
  const { camera, hand, toggleHand } = useViewStore.getState();
  const { kind, picked } = carried;

  if (picked !== null) {
    pick(picked);
  }

  // The hand would pan over what was made.
  if (hand) {
    toggleHand();
  }

  openPicker(null);
  findCanvas()?.focus({ preventScroll: true });
  placeTextDraw(screenToWorld(camera, place), kind, isFree);
  finishDrawing(kind);
}

/**
 * @description
 * Check if a finger or a pen that goes up and down on what was pressed scrolls what that is in, which the browser does by itself.
 * The style sheet says so of the button, and a word or a picture in it that is pressed says nothing.
 *
 * @param press - The press
 * @returns True if it does, false for the mouse and where the style sheet leaves the browser no gesture
 */
function isScrolling(press: PointerEvent): boolean {
  if (press.pointerType === "mouse") {
    return false;
  }

  for (let element = press.target instanceof Element ? press.target : null; element !== null; element = element.parentElement) {
    const { touchAction } = getComputedStyle(element);

    if (touchAction !== "" && touchAction !== "auto") {
      return touchAction.includes("pan-y");
    }
  }

  return true;
}

/**
 * @description
 * Follow a press of the pointer on a tool, or on a picture of a picker, and carry it along once it moves: letting go of it on the canvas makes one there,
 * and anywhere else makes nothing, as Escape does, and as letting go where the page could not hear of it. A press that goes nowhere is left for the click it becomes.
 * It is the same by mouse, pen and finger. A finger that scrolls what it is on carries nothing: it carries once it goes to the side,
 * and the browser takes it back when it scrolls.
 *
 * @param press - The press
 * @param carried - What is carried
 */
export function carryTool(press: PointerEvent, carried: ICarried): void {
  if (!isMainPress(press) || !press.isPrimary) {
    return;
  }

  const following = new AbortController();
  const { signal } = following;
  const scrolls = isScrolling(press);
  const focused = document.activeElement;
  let isCarrying = false;

  /**
   * @description
   * Let go of what is carried. The click that a browser makes of a press that ends where it began is not one of the button then.
   * A picker that was out of the way is back, and so is the focus, which was lost with what had it there.
   */
  const end = (): void => {
    following.abort();

    if (isCarrying) {
      const swallow = (event: MouseEvent): void => {
        event.preventDefault();
        event.stopPropagation();
      };

      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, true));
      document.documentElement.removeAttribute("data-carrying");
      useToolStore.getState().carry(null);

      if (focused instanceof HTMLElement && (document.activeElement === null || document.activeElement === document.body)) {
        focused.focus({ preventScroll: true });
      }
    }
  };

  /**
   * @description
   * Follow the pointer
   *
   * @param event - The pointer moving
   */
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== press.pointerId) {
      return;
    }

    if (!isMainHeld(event)) {
      end();

      return;
    }

    last = { x: event.clientX, y: event.clientY, isFinger: event.pointerType === "touch" };

    const [across, down] = [Math.abs(last.x - press.clientX), Math.abs(last.y - press.clientY)];

    if (!isCarrying && Math.hypot(across, down) >= CARRY_THRESHOLD && (!scrolls || across > down)) {
      isCarrying = true;
      document.documentElement.setAttribute("data-carrying", "");
      useToolStore.getState().carry(carried);
    }

    moveGhost();
  };

  /**
   * @description
   * Make what is carried where it is let go of
   *
   * @param event - The pointer going up
   */
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== press.pointerId) {
      return;
    }

    const place = isCarrying ? findDrop({ x: event.clientX, y: event.clientY }) : null;

    end();

    if (place !== null) {
      drop(carried, place, event.ctrlKey || event.metaKey);
    }
  };

  /**
   * @description
   * Give up on Escape, which nothing else hears of then
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (isCarrying && event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      end();
    }
  };

  /**
   * @description
   * Keep a menu from opening over what is carried
   *
   * @param event - What asked for it
   */
  const onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  window.addEventListener("pointermove", onMove, { signal });
  window.addEventListener("pointerup", onUp, { signal });
  window.addEventListener("pointercancel", event => event.pointerId === press.pointerId && end(), { signal });
  window.addEventListener("keydown", onKeyDown, { capture: true, signal });
  // A browser would drag a picture away by itself, and the pointer with it. So would a menu take it that another button or a finger at rest asks for.
  window.addEventListener("dragstart", event => event.preventDefault(), { signal });
  window.addEventListener("contextmenu", onContextMenu, { capture: true, signal });
}
