import type { TNullable } from "@eoussama/core";
import type { KeyboardEvent, PointerEvent } from "react";

import type { TPanel } from "../core/enums/panel.enum.ts";
import type { IPanelResize } from "../core/types/panel.type.ts";

import { useRef, useState } from "react";
import { PANEL_RESIZE_STEP, PANELS } from "../core/consts/panel.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { getHelpRoom } from "../core/help/room.helper.ts";
import { fitPanels, getMaxPanelWidth } from "../core/panel/panel.helper.ts";
import { getWay } from "../core/utils/direction.ts";
import { holdPress, isMainPress } from "../core/utils/press.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Resize a panel from its edge, which is its left one: by dragging it, with the keyboard, and back to its default width with a double click.
 * The width goes to the settings as the pointer moves, so the panel follows it and is kept as it is left.
 * A panel is never made so wide that the stage has less than its least width.
 *
 * @param panel - The panel to resize
 * @returns Whether the edge is being dragged, and the handlers to put on it
 */
export function usePanelResize(panel: TPanel): IPanelResize {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<TNullable<{ x: number; width: number }>>(null);
  const { initial, max, min } = PANELS[panel].widths;

  /**
   * @description
   * Read how wide the panel shows, which is narrower than it was left in a window without the room
   *
   * @returns Its width, in CSS pixels
   */
  const readWidth = (): number => fitPanels(useSettingsStore.getState().settings, window.innerWidth, getHelpRoom())[panel];

  /**
   * @description
   * Take a width for the panel, as far as the window has room for it.
   * Where the other panel gave way to the stage it is left as it shows, or it would give way again and the edge would not follow the pointer.
   *
   * @param width - The width asked for, in CSS pixels
   */
  const resize = (width: number): void => {
    const { settings, resizePanel } = useSettingsStore.getState();
    const other = panel === EPanel.SIDE ? EPanel.SHEET : EPanel.SIDE;

    if (!settings.panels[other].collapsed) {
      resizePanel(other, fitPanels(settings, window.innerWidth, getHelpRoom())[other]);
    }

    resizePanel(panel, Math.min(width, getMaxPanelWidth(settings, panel, window.innerWidth, getHelpRoom())));
  };

  /**
   * @description
   * End the drag, leaving the panel as wide as it is
   */
  const end = (): void => {
    dragRef.current = null;
    setDragging(false);
  };

  /**
   * @description
   * End the drag and give the panel back the width it had when the drag began
   */
  const cancel = (): void => {
    if (dragRef.current !== null) {
      resize(dragRef.current.width);
      end();
    }
  };

  return {
    dragging,
    handlers: {
      onMouseDown: holdPress,

      onPointerDown(event: PointerEvent<HTMLElement>): void {
        if (!isMainPress(event)) {
          return;
        }

        // The edge keeps the pointer for the whole drag, wherever it goes.
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { x: event.clientX, width: readWidth() };
        setDragging(true);
      },

      onPointerMove(event: PointerEvent<HTMLElement>): void {
        if (dragRef.current !== null) {
          resize(dragRef.current.width + getWay() * (dragRef.current.x - event.clientX));
        }
      },

      onPointerUp: end,
      onPointerCancel: cancel,

      onKeyDown(event: KeyboardEvent<HTMLElement>): void {
        if (event.key === "Escape" && dragRef.current !== null) {
          cancel();
        }
        else if (event.key === "ArrowLeft") {
          resize(readWidth() + getWay() * PANEL_RESIZE_STEP);
        }
        else if (event.key === "ArrowRight") {
          resize(readWidth() - getWay() * PANEL_RESIZE_STEP);
        }
        else if (event.key === "Home") {
          resize(min);
        }
        else if (event.key === "End") {
          resize(max);
        }
        else if (event.key === "Enter") {
          resize(initial);
        }
        else {
          return;
        }

        // The key was the edge's: it is no shortcut, and scrolls nothing.
        event.preventDefault();
      },

      onDoubleClick(): void {
        resize(initial);
      },
    },
  };
}
