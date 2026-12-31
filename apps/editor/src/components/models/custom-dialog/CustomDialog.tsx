import type { JSX } from "react";

import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { CUSTOM_MODELS_PART } from "../../../core/consts/part.const.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";



/**
 * @description
 * The dialog of the custom models of the project: the ones a server with open.mp or SA-MP 0.3.DL hands its players,
 * which a script declares with AddCharModel and AddSimpleModel. What it holds is loaded once it is first opened.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function CustomDialog(): JSX.Element {
  const open = useDialogStore(state => state.customs);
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
      <DialogContent finalFocus={findLastFocus} className="flex flex-col gap-0 dialog-parts p-0 sm:max-w-[36rem]">
        <div className="flex shrink-0 flex-col gap-1 border-b px-4 py-3 pr-12">
          <DialogTitle>Custom models</DialogTitle>
          <DialogDescription className="text-xs text-pretty">
            The models your server hands its players, on open.mp and SA-MP 0.3.DL. Their files stay in this browser with your projects.
            A project file names them and does not hold them.
          </DialogDescription>
        </div>

        <LoadedPart part={CUSTOM_MODELS_PART} what="The custom models" props={{}} />
      </DialogContent>
    </Dialog>
  );
}

export default CustomDialog;
