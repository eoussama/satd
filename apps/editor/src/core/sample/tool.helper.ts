import type { TNullable } from "@eoussama/core";

import type { IColorGoal } from "../types/sample.type.ts";

import { t } from "@satd/language";
import { useSampleStore } from "../../state/sample.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { showWithKeys } from "../ahead/ahead.helper.ts";
import { askForPart } from "../app/ask.helper.ts";
import { SAMPLE_PART } from "../consts/part.const.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { toggleStageTool } from "../tool/stage-tool.helper.ts";
import { findCanvas } from "../utils/focus.ts";



/**
 * @description
 * Check if a key that is pressed is for the color picker: an arrow key or Enter, while the tool is taken up and the canvas has the keys
 *
 * @param event - The key going down
 * @returns True if it is, false otherwise
 */
export function isSampleKey(event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey">): boolean {
  const { altKey, ctrlKey, key, metaKey } = event;

  return useToolStore.getState().tool === EStageTool.COLOR && (key.startsWith("Arrow") || key === "Enter") && !(altKey || ctrlKey || metaKey) && document.activeElement === findCanvas();
}

/**
 * @description
 * Take up the color picker. The canvas has the keys while it is, since the arrow keys and Enter are for it.
 * What reads the screen is loaded ahead with the other parts of the editor, and the keys that are for it wait until then.
 * Where it is not there and cannot be had, that is said, and the tool is put down again.
 *
 * @param goal - What a color is taken for, or null for what is selected, which it is unless given
 */
export function takeColorTool(goal: TNullable<IColorGoal> = null): void {
  if (useToolStore.getState().tool !== EStageTool.COLOR) {
    toggleStageTool(EStageTool.COLOR);
  }

  useSampleStore.getState().aim(goal);
  findCanvas()?.focus({ preventScroll: true });

  if (SAMPLE_PART.get() !== null) {
    return;
  }

  const arrival = askForPart(SAMPLE_PART, t("sample.theColorPicker"), () => takeColorTool(goal));

  void showWithKeys(arrival, () => {}, { isForIt: isSampleKey });
  void arrival.then((part) => {
    if (part === null && useToolStore.getState().tool === EStageTool.COLOR) {
      useToolStore.getState().take(null);
    }
  });
}

/**
 * @description
 * Take up the color picker for what is selected, or put it down where it is taken up already
 */
export function toggleColorTool(): void {
  if (useToolStore.getState().tool === EStageTool.COLOR) {
    useToolStore.getState().take(null);
  }
  else {
    takeColorTool();
  }
}
