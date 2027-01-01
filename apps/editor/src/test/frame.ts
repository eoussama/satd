import type { IFrame } from "../core/types/frame.type.ts";
import type { IContextCall } from "./context.ts";

import { createDocument } from "@satd/model";

import { DEFAULT_BACKGROUND } from "../core/consts/background.const.ts";
import { ERulerUnit } from "../core/enums/ruler-unit.enum.ts";
import { EViewMode } from "../core/enums/view-mode.enum.ts";
import { layOut } from "./layout.ts";



/**
 * @description
 * Make a frame that shows a game's screen of 640 by 448, where a unit is a pixel, at twice its size
 * from (100, 60) of a canvas of 1000 by 700, with neither the grid nor the rulers
 *
 * @param change - What differs from that frame
 * @returns The frame
 */
export function frame(change: Partial<IFrame> = {}): IFrame {
  const base = {
    document: createDocument({ name: "Untitled" }),
    hidden: new Set<string>(),
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: [],
    selection: [],
    selectedGroups: [],
    hovered: null,
    hoveredGroup: null,
    locked: new Set<string>(),
    hasHandles: true,
    distances: null,
    drag: null,
    typing: null,
    camera: { x: -50, y: -30, zoom: 2 },
    screen: { width: 640, height: 448 },
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    options: { grid: false, rulers: false, guides: true, snapping: true, outline: false, gridSize: 10 },
    guides: [],
    guiding: { hovered: null, moved: null, selected: null },
    rulerUnit: ERulerUnit.CANVAS,
    cursor: null,
    ...change,
  };

  return { layout: layOut(base.document.textdraws, { screen: base.screen, hidden: base.hidden }), ...base };
}

/**
 * @description
 * Pick the rectangles a painting filled in one color
 *
 * @param calls - The calls of the painting
 * @param fillStyle - The color
 * @returns The calls that filled them
 */
export function fills(calls: ReadonlyArray<IContextCall>, fillStyle: string): Array<IContextCall> {
  return calls.filter(call => call.method === "fillRect" && call.state.fillStyle === fillStyle);
}
