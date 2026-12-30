import type { JSX } from "react";

import { useEffect, useLayoutEffect, useRef } from "react";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSelectedGuide } from "../../../hooks/selected-guide.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import DocumentProperties from "../../properties/document-properties/DocumentProperties.tsx";
import GuideProperties from "../../properties/guide-properties/GuideProperties.tsx";
import SelectionProperties from "../../properties/selection-properties/SelectionProperties.tsx";
import Panel from "../panel/Panel.tsx";



/**
 * @description
 * The properties panel, at the right of the stage. It shows the properties of the selected TextDraws, or those of the selected guide,
 * and the settings of the document and of the screen while nothing is selected.
 * The fields stay as they are from one selection to the next, which costs a fraction of making them anew:
 * each gives up what was half typed in it once it shows the value of something else.
 * When what has the focus goes away with the properties it was among, as the button that deletes does with what it deleted,
 * the focus stays in the panel, on what it shows in their place.
 *
 * @returns The rendered panel
 */
function PropertiesPanel(): JSX.Element {
  const textdraws = useSelectedTextDraws();
  const ref = useRef<HTMLDivElement>(null);
  const heldRef = useRef(false);
  const guide = useSelectedGuide();
  const empty = textdraws.length === 0;
  const subject = !empty ? "selection" : guide === null ? "document" : "guide";

  // The store tells of a change before the panel shows it, while what has the focus is still there.
  useEffect(() => useDocumentStore.subscribe(() => {
    heldRef.current = ref.current?.contains(document.activeElement) === true;
  }), []);

  // Left alone, the focus would go with what had it, and the keyboard would start over from the top of the window.
  useLayoutEffect(() => {
    if (heldRef.current && ref.current?.contains(document.activeElement) !== true) {
      ref.current?.focus();
    }
  }, [subject]);

  return (
    <Panel panel={EPanel.PROPERTIES}>
      <div ref={ref} role="group" aria-label={`Properties of the ${subject}`} tabIndex={-1} className="flex flex-col focus-frame [--frame-offset:-2px]">
        {!empty && <SelectionProperties textdraws={textdraws} />}
        {empty && guide !== null && <GuideProperties guide={guide} />}
        {empty && guide === null && <DocumentProperties />}
      </div>
    </Panel>
  );
}

export default PropertiesPanel;
