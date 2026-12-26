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
 * A dialog that opened without it gives the focus to what is first in it as it arrives, as it does with one that was there.
 *
 * @param props - The loaded part props
 * @returns The rendered part, or what stands in its place
 */
function LoadedPart<TProps extends object>(props: ILoadedPartProps<TProps>): JSX.Element {
  const { part, what, props: given } = props;
  const { component, error, retry } = useLoadedComponent(part);
  const isThere = component !== null;
  const wasThereRef = useRef(isThere);

  useLayoutEffect(() => {
    const first = findFirstFocus();

    if (isThere && !wasThereRef.current && first instanceof HTMLElement && document.activeElement?.closest("[data-slot=dialog-content]") != null) {
      first.focus();
    }
  }, [isThere]);

  if (component !== null) {
    return createElement(component, given);
  }

  return error === null
    ? <p className="animate-late flex flex-1 items-center justify-center p-5 text-xs text-muted-foreground">Loading</p>
    : <LoadFailure what={what} error={error} onRetry={retry} />;
}

export default LoadedPart;
