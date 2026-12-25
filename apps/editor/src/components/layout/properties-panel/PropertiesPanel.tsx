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
 * The properties are made anew for each selection, so that nothing half typed for one is ever left in a field for another.
 *
 * @returns The rendered panel
 */
function PropertiesPanel(): JSX.Element {
  const textdraws = useSelectedTextDraws();

  return (
    <Panel panel={EPanel.PROPERTIES}>
      {textdraws.length === 0
        ? <DocumentProperties />
        : <SelectionProperties key={textdraws.map(textdraw => textdraw.id).join(" ")} textdraws={textdraws} />}
    </Panel>
  );
}

export default PropertiesPanel;
