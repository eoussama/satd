import type { JSX } from "react";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import DocumentProperties from "../../properties/document-properties/DocumentProperties.tsx";
import SelectionProperties from "../../properties/selection-properties/SelectionProperties.tsx";
import Panel from "../panel/Panel.tsx";



/**
 * @description
 * The properties panel, at the right of the stage. It shows the properties of the selected TextDraws,
 * and the settings of the document and of the screen while nothing is selected.
 * The fields stay as they are from one selection to the next, which costs a fraction of making them anew:
 * each gives up what was half typed in it once it shows the value of something else.
 *
 * @returns The rendered panel
 */
function PropertiesPanel(): JSX.Element {
  const textdraws = useSelectedTextDraws();

  return (
    <Panel panel={EPanel.PROPERTIES}>
      {textdraws.length === 0
        ? <DocumentProperties />
        : <SelectionProperties textdraws={textdraws} />}
    </Panel>
  );
}

export default PropertiesPanel;
