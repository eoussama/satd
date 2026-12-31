import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { ILoadedPartProps } from "../../../core/types/props/loaded-part.props.type.ts";

import { createElement, useLayoutEffect, useRef } from "react";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import LoadFailure from "../load-failure/LoadFailure.tsx";



/**
 * @description
 * A part of the editor that is not loaded with the rest. It is there with the first render once it was loaded, which is a moment after the editor opened.
 * On a slow line it can be asked for before that: its place is empty until it arrives, and says that it is on its way when that takes long enough to wonder.
 * In a dialog that opened without it, or in what opens beside a field, what stands in its place has the focus, so that a key that closes that closes it at once,
 * and hands it to what is first in there as the part arrives. What is given to stand in for the part stands there in place of that,
 * or over it where that leaves room.
 *
 * @param props - The loaded part props
 * @returns The rendered part, or what stands in its place
 */
function LoadedPart<TProps extends object>(props: ILoadedPartProps<TProps>): JSX.Element {
  const { part, what, props: given, standIn, leavesRoom = standIn === undefined } = props;
  const { component, error, retry } = useLoadedComponent(part);
  const placeRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<TNullable<HTMLElement>>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const focused = document.activeElement;

    // What had the focus went with what stood here. A field that takes the focus by itself has it by now, and a dialog that was closed meanwhile takes none.
    if (dialog !== null && !dialog.hasAttribute("data-closed") && (focused === null || focused === document.body)) {
      const first = findFirstFocus();

      (first instanceof HTMLElement ? first : dialog).focus();
    }

    dialogRef.current = placeRef.current?.closest<HTMLElement>(":is([data-slot=dialog-content], [data-slot=popover-content])") ?? null;
  }, [component, error]);

  if (component !== null) {
    return createElement(component, given);
  }

  return (
    <div ref={placeRef} className="flex flex-1 flex-col">
      {typeof standIn === "function" ? standIn(error !== null) : standIn}
      {error === null
        ? leavesRoom && <p data-first-focus={standIn === undefined || undefined} tabIndex={standIn === undefined ? 0 : undefined} className="animate-late flex flex-1 items-center justify-center p-5 text-xs text-muted-foreground outline-none">Loading</p>
        : <LoadFailure what={what} error={error} onRetry={retry} />}
    </div>
  );
}

export default LoadedPart;
