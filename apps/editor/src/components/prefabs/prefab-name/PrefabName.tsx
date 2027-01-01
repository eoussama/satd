import type { FocusEvent, JSX, KeyboardEvent } from "react";

import type { IPrefabNameProps } from "../../../core/types/props/prefab-name.props.type.ts";

import { t } from "@satd/language";
import { useRef } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { renamePrefab } from "../../../core/prefab/manage.helper.ts";
import { isFieldEnter, isShortcutPress } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a prefab is given another name with, in the place of its name. Enter and leaving it give the name, and Escape keeps the one it has,
 * as an empty one does.
 *
 * @param props - The prefab name props
 * @returns The rendered field
 */
function PrefabName(props: IPrefabNameProps): JSX.Element {
  const { id, name, onClose } = props;
  const isDoneRef = useRef(false);

  /**
   * @description
   * Give the name that was typed, or keep the one there is, once
   *
   * @param typed - What was typed, or an empty text to keep the name
   * @param isLeft - Whether the field was left for something else, which has the focus now
   */
  const close = (typed: string, isLeft: boolean): void => {
    if (!isDoneRef.current) {
      isDoneRef.current = true;
      void renamePrefab(id, typed);
      onClose(isLeft);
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
      autoFocus
      aria-label={t("prefabs.prefabName.prefabName")}
      spellCheck={false}
      autoComplete="off"
      defaultValue={name}
      className="h-6 px-1.5 text-xs"
      onFocus={(event: FocusEvent<HTMLInputElement>) => event.currentTarget.select()}
      onBlur={(event: FocusEvent<HTMLInputElement>) => close(event.currentTarget.value, isFieldLeft(event))}
      onKeyDown={onKeyDown}
    />
  );
}

export default PrefabName;
