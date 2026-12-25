import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { useEffect, useState } from "react";
import { requestModelNames } from "../../../core/model/name.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import CustomForm from "../custom-form/CustomForm.tsx";
import CustomRow from "../custom-row/CustomRow.tsx";



/**
 * @description
 * The dialog of the custom models of the project: the ones a server with open.mp or SA-MP 0.3.DL hands its players,
 * which a script declares with AddCharModel and AddSimpleModel. It lists those the project knows, with what is missing
 * or wrong with any, and has the form that adds one or gives one its files.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function CustomDialog(): JSX.Element {
  const open = useDialogStore(state => state.customs);
  const customs = useCustomStore(state => state.customs);
  const [giving, setGiving] = useState<TNullable<number>>(null);
  const entry = customs.find(custom => custom.model === giving) ?? null;

  // What a model is based on is called by its name, which only the user's game has for most objects.
  // The dialog opens on adding a model, whatever closed it the last time.
  useEffect(() => {
    if (open) {
      requestModelNames();
    }
    else {
      setGiving(null);
    }
  }, [open]);

  /**
   * @description
   * Open or close the dialog
   *
   * @param next - Whether the dialog is open from now on
   */
  const onOpenChange = (next: boolean): void => {
    if (!next) {
      useDialogStore.getState().closeCustoms();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[36rem]">
        <div className="flex shrink-0 flex-col gap-1 border-b px-4 py-3 pr-12">
          <DialogTitle>Custom models</DialogTitle>
          <DialogDescription className="text-xs text-pretty">
            The models your server hands its players, on open.mp and SA-MP 0.3.DL. Their files stay in this browser with your projects.
            A project file names them and does not hold them.
          </DialogDescription>
        </div>

        {/* The list scrolls by itself, and both do where the window is too low for the form and a row of it. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="min-h-15 flex-1 overflow-y-auto border-b px-4">
            {customs.length === 0
              ? <p className="py-5 text-center text-xs text-muted-foreground">This project has none.</p>
              : (
                  <ul aria-label="Custom models" className="flex flex-col divide-y">
                    {customs.map(custom => <CustomRow key={custom.model} entry={custom} onGive={() => setGiving(custom.model)} />)}
                  </ul>
                )}
          </div>

          <div className="shrink-0 bg-panel p-4">
            {/* It is made anew for another model, with what is known of that one filled in. */}
            <CustomForm key={entry?.model ?? "new"} entry={entry} onDone={() => setGiving(null)} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CustomDialog;
