import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { INamePropertyProps } from "../../../core/types/props/name-property.props.type.ts";

import { useId, useRef, useState } from "react";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { giveName } from "../../../core/document/rename.helper.ts";
import { checkName } from "../../../core/textdraw/name.helper.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import FieldProblem from "../../generic/field-problem/FieldProblem.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * What is being typed in the field, and the TextDraw it is typed for
 */
interface IDraft {

  /**
   * @description
   * What the field holds while it is typed in
   */
  readonly text: string;

  /**
   * @description
   * The id of the TextDraw the name is typed for. What is typed is given up once another TextDraw is selected.
   */
  readonly id: string;
}

/**
 * @description
 * The field of the name of the selected TextDraw, which is the Pawn variable it is exported as. It stands at the top of the properties as a heading does,
 * and shows that it is a field under the pointer and while it is typed in. A name too long for it is whole in its tooltip.
 * A name typed in it is given on Enter and when the field is left, as one step, and Escape gives up on it. Either key leaves the field for the canvas:
 * the key of a tool that is pressed next is not typed over the name.
 * A name the TextDraw cannot take, as one no Pawn variable can have or the name of another TextDraw, is said to be wrong as it is typed, with why:
 * Enter then keeps the field as it is, and leaving it gives up.
 * While nothing is typed in it the field says so, and undo and redo then act on the document from it.
 *
 * @param props - The name property props
 * @returns The rendered field
 */
function NameProperty(props: INamePropertyProps): JSX.Element {
  const { textdraw } = props;
  const [draft, setDraft] = useState<TNullable<IDraft>>(null);
  const draftRef = useRef<TNullable<IDraft>>(null);
  const problemId = useId();
  const shown = textdraw.name;
  const typed = draft !== null && draft.id === textdraw.id ? draft.text : null;
  const problem = typed !== null && typed !== textdraw.name
    ? checkName(useDocumentStore.getState().history.present.state, textdraw.id, typed)
    : null;

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    const next = text === null ? null : { text, id: textdraw.id };

    draftRef.current = next;
    setDraft(next);
  };

  /**
   * @description
   * Give the TextDraw the name that was typed, as one step, unless it cannot take it
   *
   * @returns True if nothing was typed or the name was given, false if the TextDraw cannot take the name
   */
  const commit = (): boolean => {
    const current = draftRef.current;

    if (current === null || current.id !== textdraw.id) {
      edit(null);

      return true;
    }

    if (checkName(useDocumentStore.getState().history.present.state, textdraw.id, current.text) !== null) {
      return false;
    }

    edit(null);
    giveName(textdraw.id, current.text);

    return true;
  };

  /**
   * @description
   * Leave the field with the name given on Enter, or given up on Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();

      if (commit()) {
        leaveField(event.currentTarget);
      }
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      edit(null);
      leaveField(event.currentTarget);
    }
  };

  /**
   * @description
   * Give the name when the field is left, and give up on a name the TextDraw cannot take
   */
  const onBlur = (): void => {
    if (!commit()) {
      edit(null);
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Input
        aria-label="Name"
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem === null ? undefined : problemId}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        data-settled={typed === null ? "" : undefined}
        value={typed ?? shown}
        title={shown}
        className="h-6 truncate border-transparent bg-transparent px-1.5 text-sm font-semibold hover:border-input focus:border-input focus:bg-stage"
        onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, shown, (event.nativeEvent as Partial<InputEvent>).inputType))}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />

      {problem !== null && <FieldProblem id={problemId} message={problem} />}
    </div>
  );
}

export default NameProperty;
