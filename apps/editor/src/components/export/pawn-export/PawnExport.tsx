import type { JSX } from "react";

import type { TReach } from "../../../core/enums/reach.enum.ts";
import type { IChoice } from "../../../core/types/choice.type.ts";

import { joinParts, t } from "@satd/language";
import { Copy, Download } from "lucide-react";
import { useMemo } from "react";
import { findLineStarts, formatLines } from "../../../core/code/code.helper.ts";
import { runCommand } from "../../../core/commands/command.helper.ts";
import { PAWN_FILE } from "../../../core/consts/file.const.ts";
import { TARGET_CHOICES } from "../../../core/consts/target.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EReach } from "../../../core/enums/reach.enum.ts";
import { toFileName } from "../../../core/file/file.helper.ts";
import { formatCount } from "../../../core/project/time.helper.ts";
import { useScript } from "../../../hooks/script.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import { Button } from "../../ui/button.tsx";
import { DialogFooter } from "../../ui/dialog.tsx";
import OptionChoice from "../option-choice/OptionChoice.tsx";
import PawnSettings from "../pawn-settings/PawnSettings.tsx";
import ScriptView from "../script-view/ScriptView.tsx";



/**
 * @description
 * What the export dialog holds: the options at the left, and beside them the code the document becomes with them, written again as they change,
 * with what could not be written as the TextDraws have it under it. It is the code the panel beside the canvas shows, and is written in the same place.
 * Under them all are the ways the code leaves: to the clipboard, or as a file named after the project.
 *
 * With something selected, the selected TextDraws alone can be written. The options are the project's, and are kept with it.
 *
 * @returns The rendered options, code and buttons
 */
function PawnExport(): JSX.Element {
  useScript();

  const document = useSettledDocument(state => state.history.present.state);
  const count = useSettledDocument(state => state.selection.length);
  const hidden = useDocumentStore(state => state.hidden);
  const target = useExportStore(state => state.settings.pawn.target);
  const reach = useScriptStore(state => state.reach);
  const script = useScriptStore(state => state.script);
  const code = script?.code ?? "";
  const lines = useMemo(() => findLineStarts(code).length, [code]);
  const textdraws = script?.textdraws ?? [];
  const isEmpty = document.textdraws.length === 0;
  // Hiding is the editor's alone, so what is hidden is written too, and that is said.
  const unseen = textdraws.filter(textdraw => hidden.has(textdraw.id)).length;
  const reaches: ReadonlyArray<IChoice<TReach>> = [
    { value: EReach.ALL, label: t("export.allCount", { count: document.textdraws.length }), hint: t("export.everyTextdrawOfTheDocument") },
    { value: EReach.SELECTED, label: t("export.selectedCount", { count }), hint: t("export.onlyWhatIsSelectedInTheOrder") },
  ];

  return (
    <>
      <div className="flex min-h-0 flex-1 max-sm:flex-none max-sm:flex-col">
        <div className="flex w-82 shrink-0 flex-col overflow-y-auto border-e px-4 py-2 max-sm:w-full max-sm:border-e-0 max-sm:border-b">
          {count > 0 && <OptionChoice label={t("common.textdrawsTitle")} value={reach} choices={reaches} onChange={useScriptStore.getState().setReach} />}

          <OptionChoice label={t("export.pawnExport.server")} value={target} choices={TARGET_CHOICES} onChange={next => useExportStore.getState().setPawn({ target: next })} />
          <PawnSettings />
        </div>

        <div className="flex min-w-0 flex-1 flex-col max-sm:h-60 max-sm:flex-none">
          <ScriptView shown selects={false} />
        </div>
      </div>

      <DialogFooter className="items-center border-t px-4 py-3">
        <p className="me-auto min-w-0 sm:truncate text-xs text-muted-foreground tabular-nums">
          {isEmpty ? "" : joinParts([toFileName(document.name, PAWN_FILE), formatCount(textdraws.length), unseen === 0 ? "" : t("export.countOfThemHiddenHere", { count: unseen }), formatLines(lines)])}
        </p>

        <Button variant="outline" disabled={isEmpty} onClick={() => runCommand(ECommand.DOWNLOAD_AS_PAWN)}>
          <Download className="size-3.5" />
          {t("export.pawnExport.download")}
        </Button>

        <Button data-first-focus disabled={isEmpty} onClick={() => runCommand(ECommand.COPY_AS_PAWN)}>
          <Copy className="size-3.5" />
          {t("export.pawnExport.copy")}
        </Button>
      </DialogFooter>
    </>
  );
}

export default PawnExport;
