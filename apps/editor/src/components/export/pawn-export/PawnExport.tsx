import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IChoice } from "../../../core/types/choice.type.ts";
import type { INote } from "../../../core/types/note.type.ts";

import { Copy, Download, RotateCcw } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { copyText } from "../../../core/clipboard/text.helper.ts";
import { createCode, formatLines } from "../../../core/code/code.helper.ts";
import { getNoteHeight, mergeMarks } from "../../../core/code/note.helper.ts";
import { DEFAULT_PAWN_SETTINGS, LONG_SCRIPT, WRITING_DELAY } from "../../../core/consts/export.const.ts";
import { PAWN_FILE } from "../../../core/consts/file.const.ts";
import { toScriptContent, writeScript } from "../../../core/export/script.helper.ts";
import { isSameOptions } from "../../../core/export/settings.helper.ts";
import { downloadFile, toFileName } from "../../../core/file/file.helper.ts";
import { formatCount } from "../../../core/project/time.helper.ts";
import { useRestedValue } from "../../../hooks/rested-value.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import CodeView from "../../generic/code-view/CodeView.tsx";
import NoteList from "../../generic/note-list/NoteList.tsx";
import { Button } from "../../ui/button.tsx";
import { DialogFooter } from "../../ui/dialog.tsx";
import OptionChoice from "../option-choice/OptionChoice.tsx";
import PawnOptions from "../pawn-options/PawnOptions.tsx";



/**
 * @description
 * What of the document is written: every TextDraw, or the selected ones
 */
type TReach = "all" | "selected";

/**
 * @description
 * What the notes under the code are called
 */
const NOTES_TITLE = "Could not be written as it is";

/**
 * @description
 * How many lines a note is given for what it says
 */
const NOTE_LINES = 2;

/**
 * @description
 * How many notes show at once. The others are scrolled to, so that the code keeps most of the room.
 */
const NOTES_SHOWN = 2;

/**
 * @description
 * What was picked in the list of what could not be written
 */
interface IPicked {

  /**
   * @description
   * The key of the note
   */
  readonly key: string;

  /**
   * @description
   * The id of the TextDraw the note is about, or null when it is about none in particular
   */
  readonly textdrawId: TNullable<string>;
}

/**
 * @description
 * What the export dialog holds: the options at the left, and beside them the code the document becomes with them,
 * written again as they change. Under the code is what could not be written as the TextDraws have it and how much of it there is,
 * in the words of the pawn package, and each TextDraw it is about is marked in the code. A click on what is said brings its lines into view.
 * Under them all are the ways the code leaves: to the clipboard, or as a file named after the project.
 *
 * With something selected, the selected TextDraws alone can be written. The options are the project's, and are kept with it.
 *
 * @returns The rendered options, code and buttons
 */
function PawnExport(): JSX.Element {
  const document = useSettledDocument(state => state.history.present.state);
  const selected = useSelectedTextDraws();
  const hidden = useDocumentStore(state => state.hidden);
  const settings = useExportStore(state => state.settings);
  const { setPawn } = useExportStore.getState();
  const [reach, setReach] = useState<TReach>("all");
  const [picked, setPicked] = useState<TNullable<IPicked>>(null);
  const textdraws = reach === "selected" && selected.length > 0 ? selected : document.textdraws;
  // An option changes at once. The code follows it, and that of a screen of thousands waits until nothing is typed anymore.
  const rested = useRestedValue(settings, WRITING_DELAY);
  const shown = useDeferredValue(textdraws.length > LONG_SCRIPT ? rested : settings);
  const script = useMemo(() => writeScript(textdraws, shown), [textdraws, shown]);
  const code = useMemo(() => createCode(script.code), [script]);
  const notes = useMemo(() => {
    const names = new Map(textdraws.map(textdraw => [textdraw.id, textdraw.name]));

    return script.issues.map((issue, index): INote => ({
      key: `${issue.textdrawId ?? ""} ${issue.code} ${index}`,
      severity: issue.severity,
      title: names.get(issue.textdrawId ?? "") ?? document.name,
      place: null,
      message: issue.message,
    }));
  }, [script, textdraws, document.name]);
  const marks = useMemo(() => mergeMarks(script.issues.flatMap((issue) => {
    const place = script.places.get(issue.textdrawId ?? "");

    return place === undefined ? [] : [{ line: place.start, severity: issue.severity, title: issue.message }];
  })), [script]);
  // Lines of their own for each pick, so that a note that is clicked again brings its lines back into view.
  const range = useMemo(() => {
    const place = script.places.get(picked?.textdrawId ?? "");

    return place === undefined ? null : { ...place };
  }, [picked, script]);
  const name = toFileName(document.name, PAWN_FILE);
  const isEmpty = textdraws.length === 0;
  // Hiding is the editor's alone, so what is hidden is written too, and that is said.
  const unseen = textdraws.filter(textdraw => hidden.has(textdraw.id)).length;
  const reaches: ReadonlyArray<IChoice<TReach>> = [
    { value: "all", label: `All ${document.textdraws.length}`, hint: "Every TextDraw of the document." },
    { value: "selected", label: `Selected ${selected.length}`, hint: "Only what is selected, in the order of the document." },
  ];

  /**
   * @description
   * Show the lines of the TextDraw a note is about
   *
   * @param note - The note that is clicked
   */
  const onPick = (note: INote): void => {
    setPicked({ key: note.key, textdrawId: script.issues[notes.indexOf(note)]?.textdrawId ?? null });
  };

  /**
   * @description
   * Get the code as the options are now, which the code that shows may be a moment behind of
   *
   * @returns The code
   */
  const readSource = (): string => (shown === settings ? script : writeScript(textdraws, settings)).code;

  return (
    <>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-76 shrink-0 flex-col overflow-y-auto border-r px-4 py-2">
          {selected.length > 0 && <OptionChoice label="TextDraws" value={reach} choices={reaches} onChange={setReach} />}

          <PawnOptions settings={settings.pawn} imported={textdraws.some(textdraw => Object.hasOwn(settings.read, textdraw.id))} onChange={setPawn} />

          {!isSameOptions(settings.pawn, DEFAULT_PAWN_SETTINGS) && (
            <Button variant="ghost" className="-mx-2 my-1 shrink-0 justify-start gap-1.5 px-2" onClick={() => setPawn(DEFAULT_PAWN_SETTINGS)}>
              <RotateCcw className="size-3.5" />
              Reset the options
            </Button>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {isEmpty
            ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-stage px-6 text-center text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">There is no code yet</p>
                  <p>The document has no TextDraw to write.</p>
                </div>
              )
            : <CodeView label="Exported code" code={code} marks={marks} range={range} />}

          {notes.length > 0 && (
            <section aria-label={NOTES_TITLE} className="flex shrink-0 flex-col">
              <h3 className="flex h-8 shrink-0 items-center gap-2 border-y px-3 text-xs font-semibold">
                <span className="truncate">{NOTES_TITLE}</span>
                <span className="font-normal text-muted-foreground tabular-nums">{notes.length}</span>
              </h3>

              <div style={{ height: Math.min(notes.length, NOTES_SHOWN) * getNoteHeight(NOTE_LINES) }}>
                <NoteList label={NOTES_TITLE} notes={notes} lines={NOTE_LINES} picked={picked?.key ?? null} onPick={onPick} />
              </div>
            </section>
          )}
        </div>
      </div>

      <DialogFooter className="items-center border-t px-4 py-3">
        <p className="mr-auto min-w-0 truncate text-xs text-muted-foreground tabular-nums">
          {isEmpty ? "" : `${name}, ${formatCount(textdraws.length)}${unseen === 0 ? "" : `, ${unseen} of them hidden here`}, ${formatLines(code.starts.length)}`}
        </p>

        <Button variant="outline" disabled={isEmpty} onClick={() => downloadFile(PAWN_FILE, name, toScriptContent(readSource(), settings.pawn.accents))}>
          <Download className="size-3.5" />
          Download
        </Button>

        <Button data-first-focus disabled={isEmpty} onClick={() => void copyText(readSource(), `Copied the code of ${formatCount(textdraws.length)}`)}>
          <Copy className="size-3.5" />
          Copy
        </Button>
      </DialogFooter>
    </>
  );
}

export default PawnExport;
