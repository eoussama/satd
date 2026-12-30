import type { TNullable } from "@eoussama/core";
import type { KeyboardEvent, PointerEvent } from "react";

import type { TPanel } from "../core/enums/panel.enum.ts";
import type { IPanelResize } from "../core/types/panel.type.ts";

import { useRef, useState } from "react";
import { PANEL_RESIZE_STEP, PANELS } from "../core/consts/panel.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { fitPanels, getDraggedWidth, getMaxPanelWidth } from "../core/panel/panel.helper.ts";
import { asksForMenu } from "../core/utils/menu.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Resize a panel from its edge: by dragging it, with the keyboard, and back to its default width with a double click.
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
  const readWidth = (): number => fitPanels(useSettingsStore.getState().settings, window.innerWidth)[panel];

  /**
   * @description
   * Take a width for the panel, as far as the window has room for it.
   * Panels that gave way to the stage are left as they show, or they would give way again and the edge would not follow the pointer.
   *
   * @param width - The width asked for, in CSS pixels
   */
  const resize = (width: number): void => {
    const { settings, resizePanel } = useSettingsStore.getState();
    const shown = fitPanels(settings, window.innerWidth);

    for (const other of Object.values(EPanel).filter(candidate => candidate !== panel && !settings.panels[candidate].collapsed)) {
      resizePanel(other, shown[other]);
    }

    resizePanel(panel, Math.min(width, getMaxPanelWidth(settings, panel, window.innerWidth)));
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
      onPointerDown(event: PointerEvent<HTMLElement>): void {
        if (event.button !== 0 || asksForMenu(event)) {
          return;
        }

        // The edge keeps the pointer for the whole drag, wherever it goes.
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { x: event.clientX, width: readWidth() };
        setDragging(true);
      },

      onPointerMove(event: PointerEvent<HTMLElement>): void {
        if (dragRef.current !== null) {
          resize(getDraggedWidth(PANELS[panel].side, dragRef.current.width, event.clientX - dragRef.current.x));
        }
      },

      onPointerUp: end,
      onPointerCancel: cancel,

      onKeyDown(event: KeyboardEvent<HTMLElement>): void {
        const width = readWidth();
        const step = getDraggedWidth(PANELS[panel].side, 0, PANEL_RESIZE_STEP);

        if (event.key === "Escape" && dragRef.current !== null) {
          cancel();
        }
        else if (event.key === "ArrowRight") {
          resize(width + step);
        }
        else if (event.key === "ArrowLeft") {
          resize(width - step);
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
