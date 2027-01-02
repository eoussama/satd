import type { JSX, KeyboardEvent } from "react";

import type { ISavedNameProps } from "../../../core/types/props/saved-name.props.type.ts";

import { useEffect, useRef } from "react";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field something saved is given another name with, in the place of its name. It opens with the whole name selected. Enter and leaving it keep what was typed,
 * and Escape gives up on it.
 *
 * @param props - The saved name props
 * @returns The rendered field
 */
function SavedName(props: ISavedNameProps): JSX.Element {
  const { name, label, onClose } = props;
  const ref = useRef<HTMLInputElement>(null);
  const isDoneRef = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  /**
   * @description
   * End it once: the field loses the focus as it goes away, which would otherwise end it a second time
   *
   * @param text - What it is to be called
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
   * Take the name on Enter and give up on Escape. A key that only settles what an input method is composing is neither.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (!event.nativeEvent.isComposing && event.keyCode !== 229 && (event.key === "Enter" || event.key === "Escape")) {
      event.preventDefault();
      event.stopPropagation();
      close(event.key === "Escape" ? name : event.currentTarget.value, false);
    }
  };

  return <Input ref={ref} aria-label={label} dir="auto" spellCheck={false} autoComplete="off" defaultValue={name} className="h-6 text-xs" onKeyDown={onKeyDown} onBlur={event => close(event.currentTarget.value, true)} />;
}

export default SavedName;
