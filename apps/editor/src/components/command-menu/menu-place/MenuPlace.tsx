import type { JSX, KeyboardEvent } from "react";

import type { IAheadKey } from "../../../core/types/ahead.type.ts";
import type { IMenuPlaceProps } from "../../../core/types/props/menu-place.props.type.ts";

import { t } from "@satd/language";
import { createElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import { holdKey, isPicked, leaveCaret } from "../../../core/ahead/ahead.helper.ts";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { MENU_PART } from "../../../core/consts/part.const.ts";
import { isShortcutPress } from "../../../core/utils/keyboard.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The keys that are for the menu and not for the text: those that go through its rows, and Enter
 */
const MENU_KEYS: ReadonlyArray<string> = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Enter"];

/**
 * @description
 * What was pressed before anything was
 */
const NOTHING: ReadonlyArray<IAheadKey> = [];

/**
 * @description
 * What stands in the command menu while it is open: what it holds, which is loaded ahead with the other parts of the editor.
 * Until that is there a field takes what is typed, so that no letter is lost, or runs a command as it would over the canvas,
 * and what it holds goes on from it. The arrow keys and Enter are done then too, and so is what is pressed after Enter:
 * it is for what that opened. When it cannot be loaded that is said under the field, with a way to try again, and none of them is waited with.
 *
 * @param props - The menu place props
 * @returns The rendered content of the menu
 */
function MenuPlace(props: IMenuPlaceProps): JSX.Element {
  const { onType, ...given } = props;
  const { component, error, retry } = useLoadedComponent(MENU_PART);
  const [pressed, setPressed] = useState(NOTHING);
  const ref = useRef<HTMLInputElement>(null);
  const ahead = error === null ? pressed : NOTHING;

  // What the menu offers to copy is there by the time its row is picked.
  useEffect(readyCopies, []);

  // The field goes as the menu comes, which goes on from where the caret is.
  useLayoutEffect(() => {
    const field = ref.current;

    return () => field === null ? undefined : leaveCaret(field);
  }, [component]);

  if (component !== null) {
    return createElement(component, { ...given, ahead });
  }

  /**
   * @description
   * Hold a key that is for the menu and not for the text
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const isComposed = event.nativeEvent.isComposing || event.keyCode === 229;
    const held = isComposed ? null : holdKey(event, ahead, MENU_KEYS.includes(event.key) && !isShortcutPress(event));

    if (held !== null) {
      event.preventDefault();
      event.stopPropagation();
      setPressed(held);
    }
  };

  /**
   * @description
   * Take what is typed, which goes on from the first row again
   *
   * @param typed - All that is typed
   */
  const onChange = (typed: string): void => {
    setPressed(NOTHING);
    onType(typed);
  };

  /**
   * @description
   * Try again to load the menu. An Enter from before is not done after that: whoever pressed it was told that the menu was not there.
   */
  const onRetry = (): void => {
    setPressed(NOTHING);
    retry();
  };

  return (
    <div className="flex min-h-11 flex-col justify-center gap-3 p-1.5">
      <Input ref={ref} aria-label={t("commandMenu.menuPlace.commandMenu")} spellCheck={false} autoComplete="off" value={given.start} readOnly={isPicked(ahead)} className="border-transparent bg-transparent hover:border-transparent" onPointerDown={() => setPressed(NOTHING)} onChange={event => onChange(event.target.value)} onKeyDown={onKeyDown} />
      {error !== null && <div className="flex pb-4"><LoadFailure what={t("commandMenu.theCommandMenu")} error={error} onRetry={onRetry} /></div>}
    </div>
  );
}

export default MenuPlace;
