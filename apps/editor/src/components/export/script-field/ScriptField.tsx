import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { INote } from "../../../core/types/note.type.ts";
import type { IScriptFieldProps } from "../../../core/types/props/script-field.props.type.ts";

import { t } from "@satd/language";
import { useMemo, useState } from "react";
import { describeScript } from "../../../core/export/note.helper.ts";
import { useScriptField } from "../../../hooks/script-field.hook.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import NoteDrawer from "../../generic/note-drawer/NoteDrawer.tsx";
import MarkIcons from "../../layers/mark-icons/MarkIcons.tsx";



/**
 * @description
 * The Pawn code the project is exported as, to read, search and copy, and under it what could not be written as the TextDraws have it.
 * Of code under the names of a script it says there how much is named as in the script, and lists what is not.
 * It is the same in the panel beside the canvas and in the dialog that exports it. A click on a note goes to the lines of its TextDraw,
 * which are marked, and beside the canvas the TextDraw is selected with that.
 * While a change goes on that takes too long to write at once, the code is dimmed, and the bar under it says that it is behind.
 * It is loaded once it shows first, with the editor of code it is made with.
 *
 * @param props - The script field props
 * @returns The rendered field
 */
function ScriptField(props: IScriptFieldProps): JSX.Element {
  const { shown, selects } = props;
  const { ref, iconsRef, goTo } = useScriptField(shown, selects);
  const found = useScriptStore(state => state.notes);
  const isBehind = useScriptStore(state => state.isBehind) || undefined;
  const said = useScriptStore(state => describeScript(state.script));
  const isOfScript = useScriptStore(state => state.script !== null && state.script.added !== null);
  const [picked, setPicked] = useState<TNullable<string>>(null);
  const notes = useMemo(() => found.map(({ message, name, severity }, index): INote => ({ key: `${found[index]?.id ?? ""} ${index}`, severity, title: name, place: null, message })), [found]);

  /**
   * @description
   * Go to the lines a note is about. One that is about no TextDraw is only picked.
   *
   * @param note - The note that is clicked
   */
  const onPick = (note: INote): void => {
    const id = found[notes.indexOf(note)]?.id ?? null;

    setPicked(note.key);

    if (id !== null) {
      goTo(id);
    }
  };

  return (
    <div aria-busy={isBehind} className="flex min-h-0 flex-1 flex-col">
      <div ref={ref} data-slot="script-field" dir="ltr" data-behind={isBehind} className="min-h-0 flex-1 overflow-hidden bg-stage transition-opacity data-behind:opacity-60 data-behind:delay-300" />
      <MarkIcons ref={iconsRef} />

      <NoteDrawer
        label={isOfScript ? t("export.scriptField.theScript") : t("export.whatCouldNotBeWritten")}
        listLabel={isOfScript ? t("export.whatToKnowOfTheCode") : t("export.couldNotBeWrittenAsItIs")}
        said={said}
        notes={notes}
        picked={selects ? null : picked}
        onPick={onPick}
      >
        <span aria-hidden="true" data-behind={isBehind} className="hidden truncate font-normal text-muted-foreground transition-opacity delay-300 data-behind:block starting:opacity-0">{t("export.behindTheChange")}</span>
      </NoteDrawer>
    </div>
  );
}

export default ScriptField;
