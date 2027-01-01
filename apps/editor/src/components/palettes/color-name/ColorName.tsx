import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { IColorNameProps } from "../../../core/types/props/color-name.props.type.ts";

import { t } from "@satd/language";
import { useId, useRef, useState } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { checkColorName, giveColorName } from "../../../core/palette/add.helper.ts";
import { selectSettled } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import FieldProblem from "../../generic/field-problem/FieldProblem.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a color of a palette has its name in. Enter and leaving the field give it what was typed, as one step, and everything that follows the color goes on following it.
 * Escape gives up on that alone, and what the field is in stays open. A name the color cannot have is said to be wrong as it is typed, with why:
 * Enter then keeps the field as it is, and leaving it gives up.
 *
 * @param props - The color name props
 * @returns The rendered field
 */
function ColorName(props: IColorNameProps): JSX.Element {
  const { palette, color, fresh = null, isFirst = false, onClose } = props;
  const [draft, setDraft] = useState<TNullable<string>>(null);
  const draftRef = useRef<TNullable<string>>(null);
  const isDoneRef = useRef(false);
  const problemId = useId();
  const problem = draft === null ? null : checkColorName(palette, color.id, draft);

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    draftRef.current = text;
    setDraft(text);
  };

  /**
   * @description
   * End the typing, and have a field that is there for that alone go, once: it loses the focus as it does, which would end it again
   *
   * @param isKept - Whether the color is given what was typed
   * @param isLeft - Whether the field was left for something else
   */
  const finish = (isKept: boolean, isLeft: boolean): void => {
    const typed = draftRef.current;

    if (isDoneRef.current) {
      return;
    }

    isDoneRef.current = onClose !== undefined;
    edit(null);

    if (isKept && typed !== null) {
      giveColorName(palette, color.id, typed, fresh);
    }

    onClose?.(isLeft);
  };

  /**
   * @description
   * Give the name on Enter where the color can have it, and give up on it on Escape, which goes no further then
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();

      if (problem === null) {
        finish(true, false);
        selectSettled(event.currentTarget);
      }
    }
    else if (event.key === "Escape" && (draftRef.current !== null || onClose !== undefined)) {
      event.preventDefault();
      event.stopPropagation();
      finish(false, false);
    }
  };

  return (
    <div title={color.name} className="relative flex min-w-0 flex-1">
      <Input
        autoFocus={onClose !== undefined}
        aria-label={t("palettes.nameOfTheColor")}
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem === null ? undefined : problemId}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        data-first-focus={isFirst ? "" : undefined}
        data-settled={draft === null ? "" : undefined}
        value={draft ?? color.name}
        className="h-6 px-2 text-xs text-ellipsis"
        onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, color.name, (event.nativeEvent as Partial<InputEvent>).inputType))}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={(event: FocusEvent<HTMLInputElement>) => finish(problem === null, isFieldLeft(event))}
      />

      {problem !== null && <FieldProblem id={problemId} message={problem} className="right-auto start-0 max-w-58" />}
    </div>
  );
}

export default ColorName;
