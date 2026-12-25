import type { JSX } from "react";

import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What the dialog that exports a picture holds while the editor knows no files of the user's game:
 * why there is nothing true to paint, and the way to hand the files over
 *
 * @returns The rendered words and their button
 */
function PictureGate(): JSX.Element {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 text-center">
      <p className="font-medium">There is nothing true to paint yet</p>
      <p className="max-w-96 text-xs text-pretty text-muted-foreground">
        A picture is painted with the fonts and the sprites of your own copy of the game, and SATD ships none of them.
        Give it your game folder first. The outline view is not what a player sees, so it is not exported.
      </p>
      <Button data-first-focus className="mt-3" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>Game files</Button>
    </div>
  );
}

export default PictureGate;
