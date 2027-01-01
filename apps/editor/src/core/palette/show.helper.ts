import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { PALETTE_SECTION_PART, PALETTES_PART } from "../consts/part.const.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { showHalf } from "../panel/half.helper.ts";



/**
 * @description
 * What the section of the palettes is loaded with
 */
type TPaletteSectionPart = NonNullable<ReturnType<(typeof PALETTE_SECTION_PART)["get"]>>;

/**
 * @description
 * Go to the palettes from anywhere: they are among the properties of the document, which show while nothing is selected.
 * The section has the keys once it is there.
 */
export function showPalettes(): void {
  useDocumentStore.getState().select([]);
  useGuideStore.getState().select(null);
  showHalf(EHalf.PROPERTIES);
  usePropertiesStore.getState().ask(EAsk.PALETTES);
}

/**
 * @description
 * What is said could not be loaded where what changes palettes could not be
 */
const WHAT = t("palette.show.thePalettes");

/**
 * @description
 * Go to the palettes and do something to them there. What does so is loaded ahead with the other parts of the editor.
 *
 * @param change - Does it
 */
export function showChanged(change: (part: TPaletteSectionPart) => void): void {
  const part = PALETTE_SECTION_PART.get();

  showPalettes();

  if (part !== null) {
    change(part);

    return;
  }

  void askForPart(PALETTE_SECTION_PART, WHAT, () => showChanged(change)).then(loaded => loaded !== null && change(loaded));
}

/**
 * @description
 * Bring the project that is on to the palettes of the browser that have other colors, as one step of it alone
 *
 * @param ids - The ids of the palettes, all of them unless given
 */
export function takePalettes(ids?: ReadonlyArray<string>): void {
  const part = PALETTES_PART.get();

  if (part !== null) {
    part.takeSharedPalettes(ids);

    return;
  }

  void askForPart(PALETTES_PART, WHAT, () => takePalettes(ids)).then(loaded => loaded?.takeSharedPalettes(ids));
}
