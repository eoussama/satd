import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { TShared } from "../../../core/properties/mixed.helper.ts";
import type { IColorInputProps } from "../../../core/types/props/color-input.props.type.ts";

import { formatHexColor, isSameNamed } from "@satd/model";
import { useId, useRef, useState } from "react";
import { readColor } from "../../../core/color/color.helper.ts";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { leaveField, selectSettled } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";
import FieldProblem from "../field-problem/FieldProblem.tsx";



/**
 * @description
 * What is being typed in the field, and the color it is typed over
 */
interface IDraft {

  /**
   * @description
   * What the field holds while it is typed in
   */
  readonly text: string;

  /**
   * @description
   * The color the field showed when the typing began. What is typed is given up once the field has another:
   * it was typed for that color, and what the field edits may no longer be what it edited then.
   */
  readonly over: TShared<TColor>;

  /**
   * @description
   * What the color followed then, or null where it was free. Letting go of a palette leaves the color the very same.
   */
  readonly named: TNullable<INamedColor>;
}

/**
 * @description
 * What is said of something typed that is no color
 */
const NO_COLOR = "That is not a color. Write one as 0xRRGGBBAA or #RRGGBB.";

/**
 * @description
 * What is said of it where it could have been the name of one as well
 */
const NO_NAME = "That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB.";

/**
 * @description
 * The field a color is typed in, which has it written as Pawn writes it, 0xRRGGBBAA. What is typed is set on Enter and when the field is left.
 * It is read with or without its alpha, after 0x, a # or nothing, and as the signed decimal number older editors wrote. What is not a color is said to be wrong
 * on Enter, with how one is written, and given up on when the field is left or on Escape. What is typed is given up too when the color changes under it,
 * as it does when something else is selected. While nothing is typed in it the field says so, and undo and redo then act on the document from it.
 *
 * A color that follows one of a palette shows by the name of that in place of its number. Such a name can be typed too, as gold, $gold, Los_Santos.gold or gold 50%,
 * and what reads as a color is one before it is a name. A long name is cut, and whole over the field.
 *
 * @param props - The color input props
 * @returns The rendered field
 */
function ColorInput(props: IColorInputProps): JSX.Element {
  const { title, value, names, isFirst = false, className, onSet } = props;
  const [draft, setDraft] = useState<TNullable<IDraft>>(null);
  const [invalid, setInvalid] = useState(false);
  const draftRef = useRef<TNullable<IDraft>>(null);
  const problemId = useId();
  const { name = null, named = null } = names ?? {};
  const mixed = isMixed(value);
  const shown = mixed ? "" : name ?? formatHexColor(value);
  const isTypedOver = (typing: IDraft): boolean => typing.over === value && isSameNamed(typing.named ?? undefined, named ?? undefined);
  const typed = draft !== null && isTypedOver(draft) ? draft.text : null;
  const isProblem = invalid && typed !== null;

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    const next: TNullable<IDraft> = text === null ? null : { text, over: value, named };

    draftRef.current = next;
    setDraft(next);
    setInvalid(false);
  };

  /**
   * @description
   * Set the color that was typed, if it is one, or have the color follow the one of a palette that was typed by its name.
   * What the field says already is left as it is: a name with how opaque it is says that in whole percents alone.
   *
   * @returns True if nothing was typed or what was typed is a color, false otherwise
   */
  const commit = (): boolean => {
    const current = draftRef.current;

    if (current === null || !isTypedOver(current) || current.text === shown) {
      edit(null);

      return true;
    }

    const [error, color] = readColor(current.text);
    const meant = error === null ? null : names?.read(current.text) ?? null;

    if (error !== null && meant === null) {
      return false;
    }

    edit(null);

    if (color !== null) {
      onSet(color);
    }
    else if (meant !== null) {
      names?.onFollow(meant);
    }

    return true;
  };

  /**
   * @description
   * Set what was typed on Enter and keep the field, unless it is not a color, which is then said.
   * Escape gives up on what was typed and leaves the field.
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
        selectSettled(event.currentTarget);
      }
      else {
        setInvalid(true);
      }
    }
    else if (event.key === "Escape") {
      // Giving up on what was typed is all the key does then: a dialog the field is in stays open.
      if (draftRef.current !== null) {
        event.stopPropagation();
      }

      event.preventDefault();
      edit(null);
      leaveField(event.currentTarget);
    }
  };

  /**
   * @description
   * Set what was typed when the field is left, and give up on what is not a color
   */
  const onBlur = (): void => {
    if (!commit()) {
      edit(null);
    }
  };

  return (
    <div title={name ?? undefined} className={cn("relative flex min-w-0 flex-1", className)}>
      <Input
        aria-label={title}
        aria-invalid={isProblem || undefined}
        aria-describedby={isProblem ? problemId : undefined}
        spellCheck={false}
        autoComplete="off"
        data-settled={typed === null ? "" : undefined}
        value={typed ?? shown}
        placeholder={mixed ? "Mixed" : undefined}
        data-first-focus={isFirst ? "" : undefined}
        className="h-6 px-2 text-xs text-ellipsis tabular-nums"
        onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, shown, (event.nativeEvent as Partial<InputEvent>).inputType))}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />

      {isProblem && <FieldProblem id={problemId} message={names?.hasAny === true ? NO_NAME : NO_COLOR} className="max-w-58" />}
    </div>
  );
}

export default ColorInput;
