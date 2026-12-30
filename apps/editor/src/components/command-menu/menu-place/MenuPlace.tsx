import type { JSX, KeyboardEvent } from "react";

import type { IMenuAhead } from "../../../core/types/menu.type.ts";
import type { IMenuPlaceProps } from "../../../core/types/props/menu-place.props.type.ts";

import { createElement, useEffect, useState } from "react";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { MENU_PART } from "../../../core/consts/part.const.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * What was pressed before anything was
 */
const NOTHING: IMenuAhead = { rows: 0, isEntered: false };

/**
 * @description
 * What stands in the command menu while it is open: what it holds, which is loaded ahead with the other parts of the editor.
 * Until that is there a field takes what is typed, so that no letter is lost, or runs a command as it would over the canvas,
 * and what it holds goes on from it. The arrow keys and Enter are done then too, and what is pressed after Enter is meant for nothing here.
 * When it cannot be loaded that is said under the field, with a way to try again, and Enter is no longer waited with.
 *
 * @param props - The menu place props
 * @returns The rendered content of the menu
 */
function MenuPlace(props: IMenuPlaceProps): JSX.Element {
  const { onType, ...given } = props;
  const { component, error, retry } = useLoadedComponent(MENU_PART);
  const [pressed, setPressed] = useState(NOTHING);
  const ahead = error === null ? pressed : NOTHING;

  // What the menu offers to copy is there by the time its row is picked.
  useEffect(readyCopies, []);

  if (component !== null) {
    return createElement(component, { ...given, ahead });
  }

  /**
   * @description
   * Note a key that is for the menu and not for the text
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const rows = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;

    if (event.nativeEvent.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || (rows === 0 && event.key !== "Enter")) {
      return;
    }

    event.preventDefault();

    if (!ahead.isEntered) {
      setPressed({ rows: ahead.rows + rows, isEntered: rows === 0 });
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
      <Input aria-label="Command menu" spellCheck={false} autoComplete="off" value={given.start} readOnly={ahead.isEntered} className="border-transparent bg-transparent hover:border-transparent" onChange={event => onChange(event.target.value)} onKeyDown={onKeyDown} />
      {error !== null && <div className="flex pb-4"><LoadFailure what="The command menu" error={error} onRetry={onRetry} /></div>}
    </div>
  );
}

export default MenuPlace;
