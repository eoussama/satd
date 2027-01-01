import type { FocusEvent, JSX, KeyboardEvent } from "react";

import type { IPaletteNameProps } from "../../../core/types/props/palette-name.props.type.ts";

import { t } from "@satd/language";
import { useRef } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { givePaletteName } from "../../../core/palette/section.helper.ts";
import { isFieldEnter, isShortcutPress } from "../../../core/utils/keyboard.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a palette is given a name in, in its row of the list. It opens with the whole name selected, so that typing replaces it.
 * Enter and leaving the field keep what was typed, as one step, and Escape gives up on it. Any text is a name but an empty one, with which the palette keeps the one it has.
 *
 * @param props - The palette name props
 * @returns The rendered field
 */
function PaletteName(props: IPaletteNameProps): JSX.Element {
  const { palette, onClose } = props;
  const isDoneRef = useRef(false);

  /**
   * @description
   * End the renaming once: the field loses the focus as it goes away, which would otherwise end it a second time
   *
   * @param text - What the palette is called from now on, nothing for the name it has
   * @param isLeft - Whether the field was left for something else
   */
  const close = (text: string, isLeft: boolean): void => {
    if (!isDoneRef.current) {
      isDoneRef.current = true;
      givePaletteName(palette, text);
      onClose(isLeft);
    }
  };

  /**
   * @description
   * Take the name on Enter and give up on Escape, and keep every key from what the field is in but what can be a shortcut, which the editor is to hear.
   * A key that only settles what an input method is composing is neither.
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
      aria-label={t("palettes.nameOfThePalette")}
      spellCheck={false}
      autoComplete="off"
      data-free-name=""
      defaultValue={palette.name}
      className="h-6 min-w-0 flex-1 px-1.5 text-xs font-medium"
      onFocus={(event: FocusEvent<HTMLInputElement>) => event.currentTarget.select()}
      onBlur={(event: FocusEvent<HTMLInputElement>) => close(event.currentTarget.value, isFieldLeft(event))}
      onKeyDown={onKeyDown}
    />
  );
}

export default PaletteName;
