import type { FocusEvent, JSX, KeyboardEvent } from "react";

import type { INameFieldProps } from "../../../core/types/props/name-field.props.type.ts";

import { useRef } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { isFieldEnter, isShortcutPress } from "../../../core/utils/keyboard.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field something in a list is given another name with, in the place of its name. It opens with the whole name selected, so that typing replaces it.
 * Enter and leaving the field keep what was typed, and Escape gives up on it. Any text is a name but an empty one.
 *
 * @param props - The name field props
 * @returns The rendered field
 */
function NameField(props: INameFieldProps): JSX.Element {
  const { name, label, className, onClose } = props;
  const isDoneRef = useRef(false);

  /**
   * @description
   * End the renaming once: the field loses the focus as it goes away, which would otherwise end it a second time
   *
   * @param text - What was typed, nothing to keep the name there is
   * @param isLeft - Whether the field was left for something else
   */
  const close = (text: string, isLeft: boolean): void => {
    if (!isDoneRef.current) {
      isDoneRef.current = true;
      onClose(text, isLeft);
    }
  };

  /**
   * @description
   * Take the name on Enter and give up on Escape, and keep every key from what the field is in but what can be a shortcut, which the editor is to hear.
   * A key that only settles what an input method is composing is neither. Safari tells of one once that is over, by its key code, 229.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (!isShortcutPress(event)) {
      event.stopPropagation();
    }

    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event) || event.key === "Escape") {
      event.preventDefault();
      close(event.key === "Escape" ? "" : event.currentTarget.value, false);
    }
  };

  return (
    <Input
      ref={reveal}
      autoFocus
      aria-label={label}
      dir="auto"
      spellCheck={false}
      autoComplete="off"
      data-free-name=""
      defaultValue={name}
      className={cn("h-6 px-1.5 text-xs", className)}
      onFocus={(event: FocusEvent<HTMLInputElement>) => event.currentTarget.select()}
      onBlur={(event: FocusEvent<HTMLInputElement>) => close(event.currentTarget.value, isFieldLeft(event))}
      onKeyDown={onKeyDown}
    />
  );
}

export default NameField;
