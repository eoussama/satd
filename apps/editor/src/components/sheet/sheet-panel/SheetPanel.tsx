import type { TNullable } from "@eoussama/core";
import type { ComponentType, JSX } from "react";

import { tryCatch } from "@eoussama/core";
import { Copy, Download } from "lucide-react";
import { createElement, useEffect, useState } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import Panel from "../../layout/panel/Panel.tsx";
import { Button } from "../../ui/button.tsx";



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
  const [field, setField] = useState<TNullable<ComponentType>>(null);
  const [asked, setAsked] = useState(0);
  const [failed, setFailed] = useState(false);
  const wanted = !collapsed && field === null;

  useEffect(() => {
    if (!wanted) {
      return;
    }

    let stopped = false;

    void tryCatch<Error, { default: ComponentType }>(async () => import("../sheet-field/SheetField.tsx")).then(([error, loaded]) => {
      if (!stopped) {
        setFailed(error !== null);
        setField(() => loaded?.default ?? null);
      }
    });

    return () => {
      stopped = true;
    };
  }, [wanted, asked]);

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
      {field !== null && createElement(field)}

      {field === null && failed && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-xs text-muted-foreground">
          <p>The text could not be loaded. Check the connection and try again.</p>

          <Button variant="outline" size="sm" onClick={() => setAsked(asked + 1)}>Try again</Button>
        </div>
      )}
    </Panel>
  );
}

export default SheetPanel;
