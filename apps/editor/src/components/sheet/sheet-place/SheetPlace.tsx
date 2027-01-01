import type { FocusEvent, JSX, KeyboardEvent, SyntheticEvent } from "react";

import type { ISheetPlaceProps } from "../../../core/types/props/sheet-place.props.type.ts";

import { t } from "@satd/language";
import { useLayoutEffect, useRef } from "react";
import { leaveField } from "../../../core/utils/focus.ts";
import { isShortcutPress } from "../../../core/utils/keyboard.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";



/**
 * @description
 * What a line is indented by
 */
const INDENT = "  ";

/**
 * @description
 * What has the keys for the text of the document while its field is on its way: a plain field, in which no letter is lost, or runs a command
 * as it would over the canvas. The text goes on with what was typed in it, where the caret is, once it is there.
 * What was typed is not lost where the keys go elsewhere before that, and can be gone on with here.
 *
 * @param props - The sheet place props
 * @returns The rendered field
 */
function SheetPlace(props: ISheetPlaceProps): JSX.Element {
  const { typed } = props;
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    if (!useSheetStore.getState().isLeft) {
      ref.current?.focus();
    }
  }, []);

  /**
   * @description
   * Let go once the focus goes to another part of the editor: the text then takes no keys as it arrives. A button beside this field,
   * such as the one that tries again to load the text, is no other part, and neither is nothing, where the focus goes as the text takes its place.
   *
   * @param event - The focus leaving the field
   */
  const onBlur = (event: FocusEvent): void => {
    if (event.relatedTarget !== null && event.currentTarget.closest("[data-area]")?.contains(event.relatedTarget) !== true) {
      useSheetStore.getState().letGo();
    }
  };

  /**
   * @description
   * Note what the field holds, and where the caret is in it, unless it was let go of: the browser can tell of the caret right after that
   *
   * @param event - What was done in the field
   */
  const tell = (event: SyntheticEvent<HTMLTextAreaElement>): void => {
    const { selectionEnd, value } = event.currentTarget;

    if (useSheetStore.getState().asked !== null && (!useSheetStore.getState().isLeft || event.type === "focus")) {
      useSheetStore.getState().ask(value, value.length - selectionEnd);
    }
  };

  /**
   * @description
   * Leave the field with Escape, as any field of the editor, and have the Tab key indent the line the caret is in, as it does in the text
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      leaveField(event.currentTarget);
    }
    else if (event.key === "Tab" && !isShortcutPress(event)) {
      const { selectionStart, value } = event.currentTarget;
      const start = value.slice(0, selectionStart).lastIndexOf("\n") + 1;
      const [blanks] = /^[ \t]{0,2}/.exec(value.slice(start)) ?? [""];

      event.preventDefault();
      event.currentTarget.setRangeText(event.shiftKey ? "" : INDENT, start, event.shiftKey ? start + blanks.length : start, "preserve");
      tell(event);
    }
  };

  return (
    <textarea
      ref={ref}
      data-slot="sheet-place"
      dir="ltr"
      aria-label={t("sheet.textOfTheDocument")}
      spellCheck={false}
      autoComplete="off"
      value={typed}
      className="min-h-0 flex-1 resize-none bg-transparent px-3 py-2 font-mono text-xs text-foreground outline-none"
      onChange={tell}
      onSelect={tell}
      onFocus={tell}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    />
  );
}

export default SheetPlace;
