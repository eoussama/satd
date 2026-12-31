import type { TNullable } from "@eoussama/core";

import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { TTool } from "../types/tool.type.ts";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";



/**
 * @description
 * A tool that was taken up with a key that may still be held, and what there was before it
 */
interface IHeldTool {

  /**
   * @description
   * The tool
   */
  readonly tool: TStageTool;

  /**
   * @description
   * The key, by its place on the keyboard as a browser names it
   */
  readonly code: string;

  /**
   * @description
   * The tool that was taken up before it, or null when none was
   */
  readonly before: TNullable<TTool>;

  /**
   * @description
   * Whether the hand was on before it
   */
  readonly hand: boolean;

  /**
   * @description
   * Whether something was done with the tool since
   */
  readonly isUsed: boolean;
}

/**
 * @description
 * The tool whose key is held, or null while none is
 */
let held: TNullable<IHeldTool> = null;

/**
 * @description
 * Take up a tool that draws nothing, in place of the hand, or put it down where it is taken up already
 *
 * @param tool - The tool
 */
export function toggleStageTool(tool: TStageTool): void {
  const { take, tool: current } = useToolStore.getState();
  const { hand, toggleHand } = useViewStore.getState();

  if (hand) {
    toggleHand();
  }

  take(tool === current ? null : tool);
}

/**
 * @description
 * Tell which tool there is before a key takes up another, for holdTool
 *
 * @returns The tool that is taken up, and whether the hand is on
 */
export function readTaken(): Pick<IHeldTool, "before" | "hand"> {
  return { before: useToolStore.getState().tool, hand: useViewStore.getState().hand };
}

/**
 * @description
 * Take note of the key a tool was taken up with, which is down still. Let go of right away it leaves the tool taken up.
 *
 * @param tool - The tool
 * @param code - The key, by its place on the keyboard as a browser names it
 * @param taken - What there was before it, as readTaken told it
 */
export function holdTool(tool: TStageTool, code: string, taken: Pick<IHeldTool, "before" | "hand">): void {
  held = useToolStore.getState().tool === tool ? { tool, code, ...taken, isUsed: false } : null;
}

/**
 * @description
 * Take note that something was done with the tool that is taken up, after which letting go of its key brings back what there was before it
 */
export function noteToolUsed(): void {
  held = held === null ? null : { ...held, isUsed: true };
}

/**
 * @description
 * Take note of a key that is let go of. Where it is the one a tool was taken up with, and something was done with the tool while it was held,
 * the tool there was before is taken up again. A tool that was taken up otherwise meanwhile stays.
 * A Mac tells of no key that is let go of while Command is held, so letting go of Command lets go of the key.
 *
 * @param event - The key going up
 */
export function letGoOfTool(event: Pick<KeyboardEvent, "code" | "key">): void {
  if (held === null || (event.code !== held.code && event.key !== "Meta")) {
    return;
  }

  const { before, hand, isUsed, tool } = held;
  const { take, tool: current } = useToolStore.getState();

  held = null;

  if (!isUsed || current !== tool) {
    return;
  }

  take(before);

  if (hand) {
    useViewStore.getState().toggleHand();
  }
}

/**
 * @description
 * Forget which key is held, as the window loses the keyboard and does not hear of its release. The tool stays taken up.
 */
export function forgetHeldTool(): void {
  held = null;
}
