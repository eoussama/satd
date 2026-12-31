import type { TNullable } from "@eoussama/core";

import type { IColorGoal } from "../types/sample.type.ts";

import { useSampleStore } from "../../state/sample.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { SAMPLE_PART } from "../consts/part.const.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { toggleStageTool } from "../tool/stage-tool.helper.ts";
import { findCanvas } from "../utils/focus.ts";



/**
 * @description
 * Take up the color picker, or put it down where it is taken up already. The canvas has the keys while it is, since the arrow keys and Enter are for it.
 * What reads the screen is loaded ahead with the other parts of the editor. Where it is not there and cannot be had, that is said, and the tool is put down again.
 *
 * @param goal - What a color is taken for, or null for what is selected, which it is unless given
 */
export function toggleColorTool(goal: TNullable<IColorGoal> = null): void {
  toggleStageTool(EStageTool.COLOR);

  if (useToolStore.getState().tool !== EStageTool.COLOR) {
    return;
  }

  useSampleStore.getState().aim(goal);
  findCanvas()?.focus({ preventScroll: true });

  if (SAMPLE_PART.get() !== null) {
    return;
  }

  void askForPart(SAMPLE_PART, "The color picker", () => toggleColorTool(goal)).then((part) => {
    if (part === null && useToolStore.getState().tool === EStageTool.COLOR) {
      useToolStore.getState().take(null);
    }
  });
}
