import type { JSX } from "react";

import { endSetup } from "../../../core/setup/setup.helper.ts";
import { Button } from "../../ui/button.tsx";
import { DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import SetupChoices from "../setup-choices/SetupChoices.tsx";



/**
 * @description
 * What the setup shows: what it is, what the editor asks, and the two ways out of it, which come to the same: what is not touched stays as it is filled in.
 * What it asks scrolls where the window is low, and what stands over and under it stays. The last button has the focus first, so Enter alone is an answer.
 *
 * @returns The rendered setup
 */
function SetupView(): JSX.Element {
  return (
    <>
      <div className="flex min-h-12 shrink-0 flex-col justify-center border-b px-5 py-2">
        <DialogTitle>Set up SATD</DialogTitle>
        <DialogDescription className="text-xs">It is filled in already, and you can change all of it later.</DialogDescription>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <SetupChoices />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3">
        <Button variant="ghost" className="-ms-1" onClick={endSetup}>Skip</Button>
        <Button data-first-focus onClick={endSetup}>Done</Button>
      </div>
    </>
  );
}

export default SetupView;
