import type { JSX } from "react";

import { RotateCcw } from "lucide-react";
import { DEFAULT_PAWN_SETTINGS } from "../../../core/consts/export.const.ts";
import { isSameOptions } from "../../../core/export/settings.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { Button } from "../../ui/button.tsx";
import PawnOptions from "../pawn-options/PawnOptions.tsx";



/**
 * @description
 * The options the project is written as Pawn code with, but for the server, and under them what puts them all back as they come, once one was changed.
 * The server is none of them, and stays the one the code is for.
 * They are the project's, and are kept with it, so they are the same in the panel beside the canvas and in the dialog.
 *
 * @returns The rendered options
 */
function PawnSettings(): JSX.Element {
  const settings = useExportStore(state => state.settings);
  const imported = useSettledDocument(state => state.history.present.state.textdraws.some(textdraw => Object.hasOwn(settings.read, textdraw.id)));
  const { setPawn } = useExportStore.getState();
  const initial = { ...DEFAULT_PAWN_SETTINGS, target: settings.pawn.target };

  return (
    <>
      <PawnOptions settings={settings.pawn} imported={imported} onChange={setPawn} />

      {!isSameOptions(settings.pawn, initial) && (
        <Button variant="ghost" className="-mx-2 my-1 shrink-0 justify-start gap-1.5 px-2" onClick={() => setPawn(initial)}>
          <RotateCcw className="size-3.5" />
          Reset the options
        </Button>
      )}
    </>
  );
}

export default PawnSettings;
