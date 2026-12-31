import type { TNullable } from "@eoussama/core";
import type { KeyboardEvent, PointerEvent, RefObject } from "react";

import type { THalf } from "../core/enums/half.enum.ts";
import type { IPanelResize } from "../core/types/panel.type.ts";
import type { IHalvesSettings } from "../core/types/settings.type.ts";

import { useLayoutEffect, useRef, useState } from "react";
import { HALF_DEFAULT_SHARE, HALF_MIN_HEIGHT, PANEL_RESIZE_STEP } from "../core/consts/panel.const.ts";
import { EHalf } from "../core/enums/half.enum.ts";
import { describeShare, getOtherHalf, getPropertiesHeight, isTooLow, readCollapsedHalf, readShare, shareAt, showHalf, subscribeToHalves } from "../core/panel/half.helper.ts";
import { holdPress, isMainPress } from "../core/utils/press.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * A drag of the line between the halves
 */
interface IDrag {

  /**
   * @description
   * How far the line is from the pointer, down the window, and how far the panel is from the top of it, together, in CSS pixels
   */
  readonly offset: number;

  /**
   * @description
   * How the halves shared the panel when the drag began
   */
  readonly before: IHalvesSettings;

  /**
   * @description
   * Which of them gave way then where there is no room for both
   */
  readonly yielding: THalf;
}

/**
 * @description
 * What the line between the halves needs to be moved, and to say where it is
 */
export interface IHalfResize extends IPanelResize {

  /**
   * @description
   * The ref for the line, on which is written where it is
   */
  readonly ref: RefObject<HTMLDivElement | null>;
}

/**
 * @description
 * Share the height of the side panel between its halves from the line between them: by dragging it, with the keyboard, and evenly with a double click.
 * A half that is left no room collapses to its header, and opens again as the line is dragged back or the key for the other way is pressed.
 * One that is collapsed by a drag opens later as tall as it was before.
 * In a panel too low for both, whichever the line gives more room is the one that shows.
 * Where the line is goes to the settings as the pointer moves, and is written on the line with no render.
 *
 * @returns The ref for the line, whether it is being dragged, and the handlers to put on it
 */
export function useHalfResize(): IHalfResize {
  const [dragging, setDragging] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dragRef = useRef<TNullable<IDrag>>(null);

  useLayoutEffect(() => {
    /**
     * @description
     * Write where the line is, for a screen reader to say
     */
    const write = (): void => {
      ref.current?.setAttribute("aria-valuenow", String(readShare()));
      ref.current?.setAttribute("aria-valuetext", describeShare());
    };

    write();

    return subscribeToHalves(write);
  }, []);

  /**
   * @description
   * Put the line somewhere
   *
   * @param top - How far it is from the top of the panel, in CSS pixels
   */
  const move = (top: number): void => {
    const { height } = useHalvesStore.getState();
    const { setHalves } = useSettingsStore.getState();

    if (isTooLow(height)) {
      showHalf(top < height / 2 ? EHalf.LAYERS : EHalf.PROPERTIES);

      return;
    }

    const next = shareAt(top, height);

    setHalves(next.collapsed === null ? next : { ...dragRef.current?.before, collapsed: next.collapsed });
  };

  /**
   * @description
   * Move the line by a step. At the end of its way the half that got lower collapses, and one that is collapsed opens as low as it can be.
   *
   * @param way - 1 to give the properties more, and -1 to give the layers more
   */
  const step = (way: 1 | -1): void => {
    const { height } = useHalvesStore.getState();
    const { setHalves, settings: { halves } } = useSettingsStore.getState();
    const growing = way === 1 ? EHalf.PROPERTIES : EHalf.LAYERS;
    const collapsed = readCollapsedHalf();

    if (collapsed === getOtherHalf(growing)) {
      return;
    }

    if (isTooLow(height)) {
      showHalf(growing);

      return;
    }

    if (collapsed === growing) {
      setHalves({ share: (way === 1 ? HALF_MIN_HEIGHT : height - HALF_MIN_HEIGHT) / height, collapsed: null });

      return;
    }

    const top = getPropertiesHeight(halves.share, height);
    const next = getPropertiesHeight((top + way * PANEL_RESIZE_STEP) / height, height);

    setHalves(next === top ? { collapsed: getOtherHalf(growing) } : { share: next / height });
  };

  /**
   * @description
   * End the drag, leaving the line where it is
   */
  const end = (): void => {
    dragRef.current = null;
    setDragging(false);
  };

  /**
   * @description
   * End the drag and share the panel as it was when the drag began
   */
  const cancel = (): void => {
    if (dragRef.current !== null) {
      useSettingsStore.getState().setHalves(dragRef.current.before);
      useHalvesStore.getState().give(dragRef.current.yielding);
      end();
    }
  };

  /**
   * @description
   * Share the panel evenly, with both halves open
   */
  const reset = (): void => {
    useSettingsStore.getState().setHalves({ share: HALF_DEFAULT_SHARE, collapsed: null });
  };

  return {
    ref,
    dragging,
    handlers: {
      onMouseDown: holdPress,

      onPointerDown(event: PointerEvent<HTMLElement>): void {
        const panel = event.currentTarget.closest("[data-slot=halves]");

        if (!isMainPress(event) || panel === null) {
          return;
        }

        const { height, top } = event.currentTarget.getBoundingClientRect();
        const start = panel.getBoundingClientRect().top;

        // The line keeps the pointer for the whole drag, wherever it goes.
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
          offset: event.clientY - (top + height / 2) + start,
          before: useSettingsStore.getState().settings.halves,
          yielding: useHalvesStore.getState().yielding,
        };
        setDragging(true);
      },

      onPointerMove(event: PointerEvent<HTMLElement>): void {
        if (dragRef.current !== null) {
          move(event.clientY - dragRef.current.offset);
        }
      },

      onPointerUp: end,
      onPointerCancel: cancel,

      onKeyDown(event: KeyboardEvent<HTMLElement>): void {
        if (event.key === "Escape" && dragRef.current !== null) {
          cancel();
        }
        else if (event.key === "ArrowDown") {
          step(1);
        }
        else if (event.key === "ArrowUp") {
          step(-1);
        }
        else if (event.key === "Home") {
          move(0);
        }
        else if (event.key === "End") {
          move(useHalvesStore.getState().height);
        }
        else if (event.key === "Enter") {
          reset();
        }
        else {
          return;
        }

        // The key was the line's: it is no shortcut, and scrolls nothing.
        event.preventDefault();
      },

      onDoubleClick: reset,
    },
  };
}
