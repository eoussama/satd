import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { createElement } from "react";
import { REPEAT_PART } from "../../../core/consts/part.const.ts";
import { useRepeatStore } from "../../../state/repeat.state.ts";



/**
 * @description
 * The place of what asks for the numbers of a grid, while something is repeated in one. That is not loaded with the editor, and nothing is repeated before it is there.
 *
 * @returns The rendered popover, or null while nothing is repeated
 */
function RepeatTool(): TNullable<JSX.Element> {
  const isOpen = useRepeatStore(state => state.repeated !== null);
  const part = REPEAT_PART.get();

  return isOpen && part !== null ? createElement(part.default) : null;
}

export default RepeatTool;
