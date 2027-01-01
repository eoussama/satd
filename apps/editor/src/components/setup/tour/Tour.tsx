import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { TOUR_PART } from "../../../core/consts/part.const.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";



/**
 * @description
 * The tour: five short cards that point at the parts of the editor one after the other. It is loaded before it begins, and there is nothing of it otherwise.
 *
 * @returns The rendered tour, or nothing while nobody is shown around
 */
function Tour(): TNullable<JSX.Element> {
  const isOn = useDialogStore(state => state.tour !== null);

  return isOn ? <LoadedPart part={TOUR_PART} what={t("setup.tour.theTour")} props={{}} /> : null;
}

export default Tour;
