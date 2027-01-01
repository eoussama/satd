import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPaletteStandingProps } from "../../../core/types/props/palette-standing.props.type.ts";

import { t } from "@satd/language";
import { EPaletteStanding } from "../../../core/enums/palette-standing.enum.ts";
import { readPalettesPart } from "../../../core/palette/add.helper.ts";
import { toPaletteId } from "../../../core/palette/entry.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What is said under the name of a palette that is not as in this browser, which has other colors for it or does not have it, with the button that brings the two together.
 * What is done to such a palette here stays in the project.
 *
 * @param props - The palette standing props
 * @returns The rendered line, or null for a palette that is as in the browser
 */
function PaletteStanding(props: IPaletteStandingProps): TNullable<JSX.Element> {
  const { listed: { palette, standing }, id } = props;
  const isPrefab = useProjectStore(state => state.prefab !== null);
  const isOther = standing === EPaletteStanding.OTHER;

  if (standing === EPaletteStanding.SHARED) {
    return null;
  }

  /**
   * @description
   * Bring the two together. The line is gone after that, and the row of the palette has the keys.
   */
  const onAct = (): void => {
    const { sharePalette, takeSharedPalettes } = readPalettesPart();

    document.getElementById(toPaletteId(palette.id))?.focus();

    if (isOther) {
      takeSharedPalettes([palette.id]);
    }
    else {
      sharePalette(palette.id);
    }
  };

  return (
    <div data-slot="palette-standing" className="flex flex-wrap items-center justify-between gap-x-2 pe-3 pb-1 ps-9 text-[0.6875rem] leading-4 text-muted-foreground">
      <span id={id} className="min-w-0 text-pretty">{isOther ? t("palettes.notAsInThisBrowser") : isPrefab ? t("palettes.onlyInThisPrefab") : t("palettes.onlyInThisProject")}</span>
      <Button variant="ghost" size="sm" className="-mx-1.75 px-1.5" onClick={onAct}>{isOther ? t("palettes.paletteStanding.useThose") : t("palettes.keepInThisBrowser")}</Button>
    </div>
  );
}

export default PaletteStanding;
