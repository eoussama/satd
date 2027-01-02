import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { IPrefabSettingNameProps } from "../../../core/types/props/prefab-setting-name.props.type.ts";

import { useEffect, useRef } from "react";
import { toPlainName } from "../../../core/character/plain.helper.ts";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { isFieldEnter, isShortcutPress } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a setting of a prefab is given a name in, with the whole name selected, so that typing replaces it. Enter gives it. Where the name is typed over in its row,
 * leaving the field does as well, and Escape gives up on it. Beside a field Escape is for what the field stands in, which closes with it.
 *
 * @param props - The prefab setting name props
 * @returns The rendered field
 */
function PrefabSettingName(props: IPrefabSettingNameProps): JSX.Element {
  const { title, name, isAsked = false, onType, onName } = props;
  const isDoneRef = useRef(false);
  const ref = useRef<HTMLInputElement>(null);

  // One that stays once it gave a name shows what the setting is called with it.
  useEffect(() => {
    if (ref.current !== null) {
      ref.current.value = name;
    }
  }, [name]);

  /**
   * @description
   * Give the name once: the field loses the focus as it goes away, which would otherwise give it a second time
   *
   * @param text - What was typed
   * @param isLeft - Whether the field was left for something else
   */
  const close = (text: string, isLeft: boolean): void => {
    if (!isDoneRef.current) {
      isDoneRef.current = true;
      onName(toPlainName(text).trim(), isLeft);
    }
  };

  /**
   * @description
   * Give the name as the field is left. In what opens beside a field that closes nothing, and the field can be typed in again:
   * the focus is gone as well while somebody is in another window, and back in the field with this one.
   *
   * @param event - The event the field is told by
   */
  const onBlur = (event: FocusEvent<HTMLInputElement>): void => {
    if (isAsked) {
      close(event.currentTarget.value, isFieldLeft(event));
    }
    else if (!isDoneRef.current) {
      const text = toPlainName(event.currentTarget.value).trim();

      event.currentTarget.value = text === "" ? name : text;
      onName(text, true);
    }
  };

  /**
   * @description
   * Give the name on Enter, and keep every key from what the field is in but what can be a shortcut. A key that only settles what an input method is composing is neither.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (!isShortcutPress(event) && (isAsked || event.key !== "Escape")) {
      event.stopPropagation();
    }

    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();
      close(event.currentTarget.value, false);
    }
    else if (event.key === "Escape") {
      if (isAsked) {
        event.preventDefault();
        close("", false);
      }

      isDoneRef.current = true;
    }
  };

  return (
    <Input
      ref={ref}
      autoFocus={isAsked}
      aria-label={title}
      spellCheck={false}
      autoComplete="off"
      data-free-name=""
      data-first-focus={isAsked ? undefined : ""}
      defaultValue={name}
      className="h-6 min-w-0 flex-1 px-2 text-xs"
      onFocus={(event: FocusEvent<HTMLInputElement>) => {
        isDoneRef.current = false;
        event.currentTarget.select();
      }}
      onChange={(event: ChangeEvent<HTMLInputElement>) => onType?.(event.currentTarget.value)}
      onBlur={onType === undefined ? onBlur : undefined}
      onKeyDown={onKeyDown}
    />
  );
}

export default PrefabSettingName;
