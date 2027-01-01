import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { ILayerNameProps } from "../../../core/types/props/layer-name.props.type.ts";

import { t } from "@satd/language";
import { EMemberKind } from "@satd/model";
import { useId, useRef, useState } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { giveName } from "../../../core/document/rename.helper.ts";
import { giveGroupName } from "../../../core/group/change.helper.ts";
import { checkName } from "../../../core/textdraw/name.helper.ts";
import { isFieldEnter, isShortcutPress } from "../../../core/utils/keyboard.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import FieldProblem from "../../generic/field-problem/FieldProblem.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a TextDraw or a group is renamed in, where its name stands in its row of the list of layers.
 * It opens with the whole name selected, so that typing replaces it. Enter and leaving the field keep what was typed,
 * as one step, and Escape gives up on it. A name the TextDraw cannot take, as one no Pawn variable can have or the name of another TextDraw,
 * is said to be wrong as it is typed, with why: Enter then keeps the field open, and leaving it gives up. A group can take any name,
 * and keeps the one it has where nothing is typed.
 * The keys typed in it are its own, and never reach the list.
 *
 * @param props - The layer name props
 * @returns The rendered field
 */
function LayerName(props: ILayerNameProps): JSX.Element {
  const { name, onClose, unit } = props;
  const { id } = unit;
  const isGroup = unit.kind === EMemberKind.GROUP;
  const [value, setValue] = useState(name);
  const doneRef = useRef(false);
  const problemId = useId();
  const problem = value === name || isGroup ? null : checkName(useDocumentStore.getState().history.present.state, id, value);

  /**
   * @description
   * End the renaming once: the field loses the focus as it goes away, which would otherwise end it a second time
   *
   * @param keep - Whether what was typed is kept
   * @param left - Whether the field was left for something else
   */
  const finish = (keep: boolean, left: boolean): void => {
    if (doneRef.current) {
      return;
    }

    doneRef.current = true;

    if (keep && isGroup) {
      giveGroupName(id, value);
    }
    else if (keep) {
      giveName(id, value);
    }

    onClose(left);
  };

  /**
   * @description
   * Keep the name on Enter when the TextDraw can take it, and give up on it on Escape. The keys are not those of the list around the field,
   * but for what can be a shortcut, which the editor is to hear.
   * A key that only settles what an input method is composing is neither.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const isShortcut = event.key === "Enter" && !isFieldEnter(event);

    if (!isShortcutPress(event)) {
      event.stopPropagation();
    }

    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isShortcut) {
      // The list has the focus before anything opens, which gives it back there: the field is gone by then.
      finish(problem === null, false);
    }
    else if (event.key === "Enter") {
      event.preventDefault();

      if (problem === null) {
        finish(true, false);
      }
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      finish(false, false);
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Input
        autoFocus
        aria-label={isGroup ? t("layers.layerName.groupName") : t("layers.layerName.textdrawName")}
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem === null ? undefined : problemId}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        data-free-name={isGroup ? "" : undefined}
        value={value}
        className="-ml-1 h-6 w-[calc(100%+0.25rem)] px-1 text-xs font-medium"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={(event: FocusEvent<HTMLInputElement>) => finish(problem === null, isFieldLeft(event))}
      />

      {problem !== null && <FieldProblem id={problemId} message={problem} className="right-auto -left-1 max-w-[calc(100%+3rem)]" />}
    </div>
  );
}

export default LayerName;
