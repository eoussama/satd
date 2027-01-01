import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { createElement } from "react";
import { TYPING_PART } from "../../../core/consts/part.const.ts";
import { useWordsStore } from "../../../state/words.state.ts";



/**
 * @description
 * The place of the row of dots over the words that are selected in a text that is typed on the canvas. That comes with what one types with there, and no words
 * are selected before it is there.
 *
 * @returns The rendered row, or null while no words are selected
 */
function CanvasWords(): TNullable<JSX.Element> {
  const hasWords = useWordsStore(state => state.colors !== null);
  const part = TYPING_PART.get();

  return hasWords && part !== null ? createElement(part.default) : null;
}

export default CanvasWords;
