import type { JSX } from "react";

import type { IMenuPlaceProps } from "../../../core/types/props/menu-place.props.type.ts";

import { createElement } from "react";
import { MENU_PART } from "../../../core/consts/part.const.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * What stands in the command menu while it is open: what it holds, which is loaded ahead with the other parts of the editor.
 * Until that is there a field takes what is typed, so that no letter is lost, or runs a command as it would over the canvas,
 * and what it holds goes on from it. When it cannot be loaded that is said under the field, with a way to try again.
 *
 * @param props - The menu place props
 * @returns The rendered content of the menu
 */
function MenuPlace(props: IMenuPlaceProps): JSX.Element {
  const { onType, ...given } = props;
  const { component, error, retry } = useLoadedComponent(MENU_PART);

  if (component !== null) {
    return createElement(component, given);
  }

  return (
    <div className="flex min-h-11 flex-col justify-center gap-3 p-1.5">
      <Input aria-label="Command menu" spellCheck={false} autoComplete="off" value={given.start} className="border-transparent bg-transparent" onChange={event => onType(event.target.value)} />
      {error !== null && <div className="flex pb-4"><LoadFailure what="The command menu" error={error} onRetry={retry} /></div>}
    </div>
  );
}

export default MenuPlace;
