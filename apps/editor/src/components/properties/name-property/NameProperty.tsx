import type { TNullable } from "@eoussama/core";
import type { IMemberKey } from "@satd/model";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { INamePropertyProps } from "../../../core/types/props/name-property.props.type.ts";

import { t } from "@satd/language";
import { EMemberKind } from "@satd/model";
import { useId, useRef, useState } from "react";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { GROUP_NAME_STEM } from "../../../core/consts/group.const.ts";
import { giveName } from "../../../core/document/rename.helper.ts";
import { giveGroupName } from "../../../core/group/change.helper.ts";
import { toUnitText } from "../../../core/group/unit.helper.ts";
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
   * What the name is typed for, as toUnitText writes it. What is typed is given up once something else is selected.
   */
  readonly id: string;
}

/**
 * @description
 * Tell what keeps something from taking a name
 *
 * @param unit - The TextDraw or the group
 * @param name - The name it would take
 * @returns What is wrong with the name, or null when it can take it, as a group can take any
 */
function check(unit: IMemberKey, name: string): TNullable<string> {
  return unit.kind === EMemberKind.GROUP ? null : checkName(useDocumentStore.getState().history.present.state, unit.id, name);
}

/**
 * @description
 * The field of the name of the selected TextDraw, which is the Pawn variable it is exported as, or of the selected group, which can have any name. It stands at the top of the properties as a heading does,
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
  const { name: shown, unit } = props;
  const id = toUnitText(unit);
  const [draft, setDraft] = useState<TNullable<IDraft>>(null);
  const draftRef = useRef<TNullable<IDraft>>(null);
  const problemId = useId();
  const typed = draft !== null && draft.id === id ? draft.text : null;
  const problem = typed !== null && typed !== shown ? check(unit, typed) : null;

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    const next = text === null ? null : { text, id };

    draftRef.current = next;
    setDraft(next);
  };

  /**
   * @description
   * Give the name that was typed, as one step, unless it cannot be taken
   *
   * @returns True if nothing was typed or the name was given, false if the TextDraw cannot take the name
   */
  const commit = (): boolean => {
    const current = draftRef.current;

    if (current === null || current.id !== id) {
      edit(null);

      return true;
    }

    if (check(unit, current.text) !== null) {
      return false;
    }

    edit(null);

    if (unit.kind === EMemberKind.GROUP) {
      giveGroupName(unit.id, current.text);
    }
    else {
      giveName(unit.id, current.text);
    }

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
        aria-label={t("properties.nameProperty.name")}
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem === null ? undefined : problemId}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        data-free-name={unit.kind === EMemberKind.GROUP ? "" : undefined}
        data-settled={typed === null ? "" : undefined}
        value={typed ?? shown}
        title={shown}
        placeholder={unit.kind === EMemberKind.GROUP ? GROUP_NAME_STEM : undefined}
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
