import { findCanvas } from "./focus.ts";



/**
 * @description
 * Whether Alt was held for something since it went down
 */
let isUsed = false;

/**
 * @description
 * Take note that Alt is held for something that needs no move of the pointer, as showing distances to what is under one at rest
 */
export function noteAltUsed(): void {
  isUsed = true;
}

/**
 * @description
 * Keep the menus of the browser from opening as the Alt key is let go of, when it was held for something the pointer did:
 * a drag that Alt changes, a turn of the wheel, or a move over the canvas, where the cursor says that a drag would copy,
 * and when noteAltUsed was told that it had a use while the pointer was at rest.
 * Firefox opens its menu bar then, on Windows and on Linux, unless the pointer was pressed after the key:
 * the editor moves down in the window, and the keys that come next go to that bar.
 * It goes by the release of the key alone, not by the press. Alt pressed and let go of by itself opens the menus as ever.
 *
 * @returns Stops the watching
 */
export function watchAltKey(): () => void {
  let isPressed = false;

  // What it was held for before anybody watched it is over.
  isUsed = false;

  /**
   * @description
   * Take note of what the pointer does, and whether Alt is held for it
   *
   * @param event - The pointer going down or up, or moving
   */
  const onPointer = (event: PointerEvent): void => {
    isUsed ||= event.altKey && (isPressed || event.type === "pointerdown" || (event.target instanceof Node && findCanvas()?.contains(event.target) === true));
    isPressed = event.type === "pointermove" ? isPressed : event.type === "pointerdown";
  };

  /**
   * @description
   * Take note of a wheel that is turned with Alt held
   *
   * @param event - The turn of the wheel
   */
  const onWheel = (event: WheelEvent): void => {
    isUsed ||= event.altKey;
  };

  /**
   * @description
   * Keep the release of Alt to the editor when the pointer had a use for it
   *
   * @param event - The key that is let go of
   */
  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== "Alt") {
      return;
    }

    if (isUsed || isPressed) {
      event.preventDefault();
    }

    isUsed = false;
  };

  /**
   * @description
   * Forget what was held when the window loses the keyboard, since its release goes unheard
   */
  const onBlur = (): void => {
    isPressed = false;
    isUsed = false;
  };

  // Heard on the way down, before a drag keeps anything to itself.
  window.addEventListener("pointerdown", onPointer, true);
  window.addEventListener("pointermove", onPointer, true);
  window.addEventListener("pointerup", onPointer, true);
  window.addEventListener("pointercancel", onPointer, true);
  window.addEventListener("wheel", onWheel, { capture: true, passive: true });
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", onBlur);

  return () => {
    window.removeEventListener("pointerdown", onPointer, true);
    window.removeEventListener("pointermove", onPointer, true);
    window.removeEventListener("pointerup", onPointer, true);
    window.removeEventListener("pointercancel", onPointer, true);
    window.removeEventListener("wheel", onWheel, true);
    window.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("blur", onBlur);
  };
}
