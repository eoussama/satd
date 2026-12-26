import type { JSX } from "react";

import { TEXT_PART } from "../../../core/consts/part.const.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";



/**
 * @description
 * The text of the document beside the canvas, in which both can be edited: what is typed is on the canvas at once,
 * and what is done on the canvas is written into the text.
 * The field is loaded once it shows first, with the editor of code it is made with.
 *
 * @returns The rendered field
 */
function TextPanel(): JSX.Element {
  return <LoadedPart part={TEXT_PART} what="The text" props={{}} />;
}

export default TextPanel;
