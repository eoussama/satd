import type { FocusEvent, JSX, KeyboardEvent, SyntheticEvent } from "react";

import type { ISheetPlaceProps } from "../../../core/types/props/sheet-place.props.type.ts";

import { useLayoutEffect, useRef } from "react";
import { leaveField } from "../../../core/utils/focus.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";



/**
 * @description
 * What has the keys for the text of the document while its field is on its way: a plain field, in which no letter is lost, or runs a command
 * as it would over the canvas. The text goes on with what was typed in it, where the caret is, once it is there.
 *
 * @param props - The sheet place props
 * @returns The rendered field
 */
function SheetPlace(props: ISheetPlaceProps): JSX.Element {
  const { typed } = props;
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => ref.current?.focus(), []);

  /**
   * @description
   * Give up once the focus goes to another part of the editor: the text then takes no keys as it arrives. A button beside this field,
   * such as the one that tries again to load the text, is no other part, and neither is nothing, where the focus goes as the text takes its place.
   *
   * @param event - The focus leaving the field
   */
  const onBlur = (event: FocusEvent): void => {
    if (event.relatedTarget !== null && event.currentTarget.closest("[data-area]")?.contains(event.relatedTarget) !== true) {
      useSheetStore.getState().answer();
    }
  };

  /**
   * @description
   * Note what the field holds, and where the caret is in it, unless it was given up: the browser can tell of the caret right after that
   *
   * @param event - What was done in the field
   */
  const tell = (event: SyntheticEvent<HTMLTextAreaElement>): void => {
    const { selectionEnd, value } = event.currentTarget;

    if (useSheetStore.getState().asked !== null) {
      useSheetStore.getState().ask(value, value.length - selectionEnd);
    }
  };

  /**
   * @description
   * Leave the field with Escape, as any field of the editor
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      leaveField(event.currentTarget);
    }
  };

  return (
    <textarea
      ref={ref}
      data-slot="sheet-place"
      aria-label="Text of the document"
      spellCheck={false}
      autoComplete="off"
      value={typed}
      className="min-h-0 flex-1 resize-none bg-transparent px-3 py-2 font-mono text-xs text-foreground outline-none"
      onChange={tell}
      onSelect={tell}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    />
  );
}

export default SheetPlace;
