import type { JSX } from "react";

import { Copy, Download } from "lucide-react";
import { createElement } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";
import Panel from "../../layout/panel/Panel.tsx";



/**
 * @description
 * Load the field of the text, with the editor of code it is made with
 *
 * @returns A promise that settles with the field
 */
const loadField = async (): Promise<typeof import("../sheet-field/SheetField.tsx")> => import("../sheet-field/SheetField.tsx");

/**
 * @description
 * The panel between the layers and the stage that shows the document as text, in which both can be edited: what is typed is on the canvas at once,
 * and what is done on the canvas is written into the text. Its header copies the text and saves it as a file.
 * The field is loaded once the panel is opened first, with the editor of code it is made with.
 *
 * @returns The rendered panel, or nothing while it is collapsed
 */
function SheetPanel(): JSX.Element {
  const collapsed = useSettingsStore(state => state.settings.panels[EPanel.SHEET].collapsed);
  const { component, failed, retry } = useLoadedComponent(loadField, !collapsed);

  return (
    <Panel
      panel={EPanel.SHEET}
      actions={(
        <>
          <CommandButton command={ECommand.COPY_AS_TEXT} small align={ESide.LEFT}>
            <Copy />
          </CommandButton>

          <CommandButton command={ECommand.SAVE_AS_TEXT} small align={ESide.LEFT}>
            <Download />
          </CommandButton>
        </>
      )}
    >
      {component !== null && createElement(component)}
      {component === null && failed && <LoadFailure what="The text" onRetry={retry} />}
    </Panel>
  );
}

export default SheetPanel;
