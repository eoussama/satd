import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { useEffect, useLayoutEffect, useRef } from "react";
import { SELECTION_PART } from "../../../core/consts/part.const.ts";
import { EHalf } from "../../../core/enums/half.enum.ts";
import { useSelectedGuide } from "../../../hooks/selected-guide.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import DocumentProperties from "../../properties/document-properties/DocumentProperties.tsx";
import GuideHead from "../../properties/guide-head/GuideHead.tsx";
import GuideProperties from "../../properties/guide-properties/GuideProperties.tsx";
import SelectionHead from "../../properties/selection-head/SelectionHead.tsx";
import SideHalf from "../side-half/SideHalf.tsx";



/**
 * @description
 * Check if what has the focus is in the panel, its header included
 *
 * @param content - What the panel holds
 * @returns True if it is, false otherwise
 */
function isWithin(content: TNullable<HTMLElement>): boolean {
  return content?.closest("[data-area]")?.contains(document.activeElement) === true;
}

/**
 * @description
 * The properties, the upper half of the side panel. They are those of the selected TextDraws, under the name of the one or how many there are,
 * or those of the selected guide, and the settings of the screen, of the canvas and of the document while nothing is selected.
 * Collapsed, they still say in their header what is selected.
 * The fields stay as they are from one selection to the next, which costs a fraction of making them anew:
 * each gives up what was half typed in it once it shows the value of something else.
 * When what has the focus goes away with the properties it was among, as the button that deletes does with what it deleted,
 * the focus stays among them, on what shows in their place.
 *
 * @returns The rendered properties
 */
function PropertiesPanel(): JSX.Element {
  const textdraws = useSelectedTextDraws();
  const ref = useRef<HTMLDivElement>(null);
  const heldRef = useRef(false);
  const guide = useSelectedGuide();
  const empty = textdraws.length === 0;
  const subject = !empty ? "layout.propertiesOfTheSelection" : guide === null ? "layout.propertiesOfTheDocument" : "layout.propertiesOfTheGuide";

  // The store tells of a change before the panel shows it, while what has the focus is still there.
  useEffect(() => useDocumentStore.subscribe(() => {
    heldRef.current = isWithin(ref.current);
  }), []);

  // Left alone, the focus would go with what had it, and the keyboard would start over from the top of the window.
  useLayoutEffect(() => {
    if (heldRef.current && !isWithin(ref.current)) {
      ref.current?.focus();
    }
  }, [subject]);

  let header = <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t("layout.propertiesPanel.nothingSelected")}</span>;

  if (!empty) {
    header = <SelectionHead textdraws={textdraws} />;
  }
  else if (guide !== null) {
    header = <GuideHead guide={guide} />;
  }

  return (
    <SideHalf half={EHalf.PROPERTIES} header={header}>
      <div ref={ref} role="group" aria-label={t(subject)} tabIndex={-1} className="flex flex-col focus-frame [--frame-offset:-2px]">
        {!empty && <LoadedPart part={SELECTION_PART} what={t("layout.propertiesPanel.theProperties")} props={{ textdraws }} />}
        {empty && guide !== null && <GuideProperties guide={guide} />}
        {empty && guide === null && <DocumentProperties />}
      </div>
    </SideHalf>
  );
}

export default PropertiesPanel;
