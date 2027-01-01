import type { JSX } from "react";

import { t } from "@satd/language";
import { TEXT_PART } from "../../../core/consts/part.const.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import SheetPlace from "../sheet-place/SheetPlace.tsx";



/**
 * @description
 * The text of the document beside the canvas, in which both can be edited: what is typed is on the canvas at once,
 * and what is done on the canvas is written into the text.
 * The field is loaded once it shows first, with the editor of code it is made with. When the text is to take the keys, a plain field has them until then.
 *
 * @returns The rendered field
 */
function TextPanel(): JSX.Element {
  const asked = useSheetStore(state => state.asked);

  return <LoadedPart part={TEXT_PART} what={t("sheet.textPanel.theText")} props={{}} standIn={asked === null ? undefined : <SheetPlace typed={asked} />} />;
}

export default TextPanel;
