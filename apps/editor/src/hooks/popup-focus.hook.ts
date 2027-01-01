import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { TPopupFocus, TPopupWay } from "../core/types/focus.type.ts";

import { useLayoutEffect, useRef } from "react";
import { findAskedFocus, isFocusFree, isInMenu, watchClosing } from "../core/dialog/focus.helper.ts";
import { isReachable, listStops } from "../core/focus/stops.helper.ts";



/**
 * @description
 * What a dialog, or what opens beside a field, is given for it to have the focus as it opens and to give it back as it closes
 */
export interface IPopupFocus {

  /**
   * @description
   * The ref to put on what opens
   */
  readonly ref: RefObject<HTMLDivElement | null>;

  /**
   * @description
   * Gives the focus to what has it first, and tells Base UI that nothing is left for it to do
   *
   * @param opener - What it was opened with, as Base UI tells of it
   * @returns False
   */
  readonly initialFocus: (opener: TPopupWay) => false;

  /**
   * @description
   * What Base UI gives the focus to once what closed is gone, unless it was given back by then or something else has it
   */
  readonly finalFocus: TPopupFocus | undefined;
}

/**
 * @description
 * Have a dialog, or what opens beside a field, take the focus in the very moment it opens and give it back in the very moment it is told to close.
 * Base UI does the first with the next frame and the second once what closed has faded, which on a slow computer is long enough for a key or two:
 * those would run a shortcut of the canvas under a dialog that shows already, or go into a field of one that is closed.
 * What it asks for is what is asked of Base UI. Where that alone knows what the focus goes back to, or nothing had it, nothing has it until then:
 * the keys are the canvas's, and no longer those of what closed.
 *
 * @param first - What has the focus first: something in what opens, true for the first thing that can have it, or false for what takes it by itself
 * @param last - What has it afterward: something on the page, true for what had it before, or false for what gives it back by itself
 * @returns What it is given for that
 */
export function usePopupFocus(first: TPopupFocus | undefined, last: TPopupFocus | undefined): IPopupFocus {
  const ref = useRef<HTMLDivElement>(null);
  const isGivenRef = useRef(false);
  const lastRef = useRef(last);

  useLayoutEffect(() => {
    lastRef.current = last;
  });

  /**
   * @description
   * Take the focus from what closes and give it back, unless something else took it by itself
   *
   * @param popup - What closes
   * @param before - What had the focus before it opened, or null when that is not known
   */
  const giveBack = (popup: Element, before: TNullable<HTMLElement>): void => {
    // It is asked for in any case, since what tells it can go by how it was closed and is to know that this is over.
    const asked = findAskedFocus(lastRef.current, "");
    const target = asked === true ? before : asked;

    if (target === false || !isFocusFree(popup)) {
      return;
    }

    if (target !== null && isReachable(target)) {
      isGivenRef.current = true;
      target.focus({ preventScroll: true });
    }
    else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  return {
    ref,
    initialFocus: (opener) => {
      const popup = ref.current;
      const held = document.activeElement;

      isGivenRef.current = false;

      if (popup === null) {
        return false;
      }

      const isTaken = popup.contains(held);
      const before = held instanceof HTMLElement && held !== document.body && !isTaken ? held : null;

      watchClosing(popup, () => giveBack(popup, before));

      // A finger that opens something is not to have the keyboard of the screen come up over it.
      const asked = isTaken ? false : first === undefined && opener === "touch" ? popup : findAskedFocus(first, opener);
      const target = asked === true ? listStops(popup).find(isReachable) ?? popup : asked;

      if (target instanceof HTMLElement) {
        target.focus({ preventScroll: true });

        // A menu it was opened from closes in the same moment. It gives the focus back to its button right after this, since it had it as it was told to close.
        if (isInMenu(held)) {
          queueMicrotask(() => !popup.contains(document.activeElement) && target.focus({ preventScroll: true }));
        }

        // It is where it belongs with the next frame, and only then can what has the focus be brought into view.
        requestAnimationFrame(() => document.activeElement === target && target.scrollIntoView({ block: "nearest", inline: "nearest" }));
      }

      return false;
    },
    // Told what to give the focus to, Base UI gives it to that whatever has it by then, as what was opened while this one faded.
    finalFocus: typeof last === "function" ? closer => isGivenRef.current || !isFocusFree(ref.current) ? false : last(closer) : last,
  };
}
