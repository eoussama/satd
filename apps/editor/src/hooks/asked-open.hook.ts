import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { TAsk } from "../core/enums/ask.enum.ts";

import { useLayoutEffect, useRef, useState } from "react";
import { findCanvas } from "../core/utils/focus.ts";
import { usePropertiesStore } from "../state/properties.state.ts";



/**
 * @description
 * How a picker was opened last
 */
interface IOpening {

  /**
   * @description
   * Whether it is open still
   */
  readonly open: boolean;

  /**
   * @description
   * How many times it has been opened
   */
  readonly turn: number;

  /**
   * @description
   * Whether it was opened from elsewhere, and not from its own button
   */
  readonly isAsked: boolean;

  /**
   * @description
   * The last of what the panel was asked for that it was opened for, by its number, or 0 when it never was
   */
  readonly answered: number;
}

/**
 * @description
 * What opens and closes a picker of the properties panel
 */
export interface IAskedOpen {

  /**
   * @description
   * Whether the picker is open
   */
  readonly open: boolean;

  /**
   * @description
   * How many times it has been opened, which tells one time from another
   */
  readonly turn: number;

  /**
   * @description
   * Tells what has the focus once the picker closes: its button, or what had it when the picker was opened from elsewhere
   *
   * @returns The element to give the focus to, or true for the button where that is not on the page
   */
  readonly findFocus: () => HTMLElement | true;

  /**
   * @description
   * The button of the picker, which is brought into view when the picker is opened from elsewhere
   */
  readonly triggerRef: RefObject<HTMLButtonElement | null>;

  /**
   * @description
   * Open the picker or close it, from its own button
   *
   * @param open - Whether it is open from now on
   */
  readonly setOpen: (open: boolean) => void;
}

/**
 * @description
 * Find what the focus goes back to once a picker closes that was opened from elsewhere: what had it, or the canvas
 * where that is gone, as an item of a menu is, and where nothing had it. The properties as a whole hold the focus once a button of theirs
 * is gone, and Tab does not stop at them: the picker would give it to the first button in them, so it goes to the canvas from there too.
 *
 * @param held - What had the focus as the picker was opened
 * @returns The element to give the focus to, or true to leave that to the picker on a page with no canvas
 */
function findHeld(held: TNullable<Element>): HTMLElement | true {
  const isKept = held instanceof HTMLElement && held.tabIndex >= 0 && held.isConnected && held.closest("[role='menu']") === null;

  return isKept ? held : findCanvas() ?? true;
}

/**
 * @description
 * Keep whether a picker of the properties panel is open. It opens from its button, and when the panel is asked for it
 * from elsewhere, as a double click on a sprite of the canvas asks for what picks its texture.
 *
 * @param what - What the panel is asked for to open it, or null for a picker nothing but its button opens
 * @returns Whether it is open, and what opens and closes it
 */
export function useAskedOpen(what: TNullable<TAsk>): IAskedOpen {
  const [opening, setOpening] = useState<IOpening>({ open: false, turn: 0, isAsked: false, answered: 0 });
  const asked = usePropertiesStore(state => what !== null && state.asked === what ? state.count : 0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const heldRef = useRef<Element>(null);

  // It is open from the render on that hears of it. The panel may have been asked before there was anything to open.
  if (asked > opening.answered) {
    setOpening({ open: true, turn: opening.turn + 1, isAsked: true, answered: asked });
  }

  useLayoutEffect(() => {
    if (asked > 0) {
      heldRef.current = document.activeElement;
      triggerRef.current?.scrollIntoView({ block: "nearest" });
      usePropertiesStore.getState().answer();
    }
  }, [asked]);

  return {
    open: opening.open,
    turn: opening.turn,
    triggerRef,
    findFocus: () => opening.isAsked ? findHeld(heldRef.current) : triggerRef.current ?? true,
    setOpen: open => setOpening({ ...opening, open, turn: open ? opening.turn + 1 : opening.turn, isAsked: !open && opening.isAsked }),
  };
}
