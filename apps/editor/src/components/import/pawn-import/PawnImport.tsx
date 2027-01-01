import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { ILineRange } from "../../../core/types/code.type.ts";
import type { IReading, IReadNote } from "../../../core/types/reading.type.ts";

import { t } from "@satd/language";
import { FolderOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { getNoteHeight, mergeMarks } from "../../../core/code/note.helper.ts";
import { IMPORT_FIELD } from "../../../core/consts/import.const.ts";
import { importAsProject, importTextDraws } from "../../../core/import/import.helper.ts";
import { countTakenNames, readScript } from "../../../core/import/reading.helper.ts";
import { pickScript } from "../../../core/import/source.helper.ts";
import { useReading } from "../../../hooks/reading.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useImportStore } from "../../../state/import.state.ts";
import CodeEditor from "../../generic/code-editor/CodeEditor.tsx";
import NoteList from "../../generic/note-list/NoteList.tsx";
import { Button } from "../../ui/button.tsx";
import { DialogFooter } from "../../ui/dialog.tsx";
import FoundList from "../found-list/FoundList.tsx";
import NamedColors from "../named-colors/NamedColors.tsx";



/**
 * @description
 * How many lines a note is given for what it says, beside the code where there is little room across
 */
const NOTE_LINES = 3;

/**
 * @description
 * How many notes of a kind show at once. The others are scrolled to, so that the TextDraws that were found keep room.
 */
const NOTES_SHOWN = 2;

/**
 * @description
 * What was picked in one of the lists, for its lines to be shown in the code
 */
interface IPicked {

  /**
   * @description
   * The id of the TextDraw or the key of the note
   */
  readonly key: string;

  /**
   * @description
   * The code it was picked in. The lines are of that code, and of no other.
   */
  readonly source: string;

  /**
   * @description
   * The lines it is about
   */
  readonly range: ILineRange;
}

/**
 * @description
 * What the import dialog holds: a field the code is pasted in or opened from a file, and beside it what was read of the code
 * before anything changes. That is the TextDraws the code creates, the colors it has a name for, what could not be read with why, and what was guessed.
 * How many there are of each is told to a screen reader, whose focus is in the code. A click on any of them brings its lines into view. Under them all are the ways in: added over what the document has,
 * or in its place, either as one step, or as a project of their own on another tab. While the document has nothing there is only the first.
 *
 * @returns The rendered field, lists and buttons
 */
function PawnImport(): JSX.Element {
  const source = useImportStore(state => state.source);
  const caret = useImportStore(state => state.caret);
  const file = useImportStore(state => state.file);
  const document = useSettledDocument(state => state.history.present.state);
  const reading = useReading(source);
  const [picked, setPicked] = useState<TNullable<IPicked>>(null);
  const { textdraws, colors, unread, guessed } = reading;
  const marks = useMemo(() => mergeMarks([...unread, ...guessed].map(note => ({ line: note.range.start, severity: note.severity, title: note.message }))), [unread, guessed]);
  const taken = useMemo(() => countTakenNames(reading, document), [reading, document]);
  const shown = picked !== null && picked.source === source ? picked : null;
  const lists: ReadonlyArray<readonly [title: string, notes: ReadonlyArray<IReadNote>]> = [[t("import.couldNotBeRead"), unread], [t("import.pawnImport.guessed"), guessed]];
  const isEmpty = reading.source.trim() === "";
  const told = [textdraws.length > 0 ? t("import.pawnImport.textdrawsCount", { count: textdraws.length }) : t("import.noTextdrawFound"), ...colors.length > 0 ? [t("import.pawnImport.namedColorsCount", { count: colors.length })] : [], ...lists.flatMap(([title, notes]) => notes.length > 0 ? [`${title}: ${notes.length}`] : [])].join(". ");

  /**
   * @description
   * Show some lines of the code that was read
   *
   * @param key - What they are of
   * @param range - The lines
   */
  const onPick = (key: string, range: ILineRange): void => {
    setPicked({ key, source: reading.source, range: { ...range } });
  };

  /**
   * @description
   * Import the TextDraws of the code as it is now, which what was read last may be a moment behind of
   *
   * @param bring - Brings what was read into the editor
   */
  const onImport = (bring: (found: IReading) => void): void => {
    bring(reading.source === source ? reading : readScript(source));
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 max-sm:flex-none max-sm:flex-col">
        <div className="flex min-w-0 flex-1 flex-col max-sm:h-48 max-sm:flex-none">
          <CodeEditor
            {...IMPORT_FIELD}
            source={source}
            caret={caret}
            marks={marks}
            range={shown?.range ?? null}
            onChange={useImportStore.getState().edit}
          />
        </div>

        {/* In a window too low for the lists they are scrolled together, and never lie over the buttons. */}
        <div data-slot="import-reading" className="flex w-80 shrink-0 flex-col overflow-y-auto border-s max-sm:w-full max-sm:border-t max-sm:border-s-0">
          <p aria-live="polite" className="sr-only">{!isEmpty && told}</p>

          <h3 className="flex h-8 shrink-0 items-center gap-2 border-b px-3 text-xs font-semibold">
            {t("common.textdrawsTitle")}
            <span className="font-normal text-muted-foreground tabular-nums">{textdraws.length > 0 && textdraws.length}</span>
          </h3>

          <div className="min-h-21 flex-1">
            {textdraws.length > 0
              ? <FoundList textdraws={textdraws} picked={shown?.key ?? null} onPick={found => onPick(found.textdraw.id, found.range)} />
              : (
                  <p className="p-3 text-xs text-pretty text-muted-foreground">
                    {isEmpty
                      ? t("import.whatTheCodeCreatesIsListedHere")
                      : t("import.theCodeCreatesNoTextdrawThatCan")}
                  </p>
                )}
          </div>

          {colors.length > 0 && <NamedColors colors={colors} />}

          {lists.map(([title, notes]) => notes.length > 0 && (
            <section key={title} aria-label={title} className="flex shrink-0 flex-col">
              <h3 className="flex h-8 shrink-0 items-center gap-2 border-y px-3 text-xs font-semibold">
                {title}
                <span className="font-normal text-muted-foreground tabular-nums">{notes.length}</span>
              </h3>

              <div style={{ height: Math.min(notes.length, NOTES_SHOWN) * getNoteHeight(NOTE_LINES) }}>
                <NoteList label={title} notes={notes} lines={NOTE_LINES} picked={shown?.key ?? null} onPick={note => onPick(note.key, notes.find(({ key }) => key === note.key)?.range ?? { start: 0, end: 1 })} />
              </div>
            </section>
          ))}
        </div>
      </div>

      <DialogFooter className="items-center border-t px-4 py-3">
        <Button variant="outline" onClick={() => void pickScript()}>
          <FolderOpen className="size-3.5" />
          {t("import.pawnImport.openFile")}
        </Button>

        <p className="me-auto min-w-0 sm:truncate text-xs text-muted-foreground tabular-nums">
          {file}
          {file !== null && taken > 0 && ". "}
          {taken > 0 && t("import.countHaveANameTheDocumentHas", { count: taken })}
        </p>

        {document.textdraws.length > 0 && (
          <>
            <Button variant="outline" disabled={textdraws.length === 0} onClick={() => onImport(importAsProject)}>{t("import.asANewProject")}</Button>
            <Button variant="outline" disabled={textdraws.length === 0} onClick={() => onImport(found => importTextDraws(found, true))}>{t("import.replaceTheDocument")}</Button>
          </>
        )}

        <Button disabled={textdraws.length === 0} onClick={() => onImport(found => importTextDraws(found, false))}>{t("import.addToTheDocument")}</Button>
      </DialogFooter>
    </>
  );
}

export default PawnImport;
