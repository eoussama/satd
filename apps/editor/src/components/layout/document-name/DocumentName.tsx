import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { IDocumentNameProps } from "../../../core/types/props/document-name.props.type.ts";

import { useRef, useState } from "react";
import { cn } from "../../../core/utils/cn.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field the document is renamed in, where its name stands in the top bar, and on its tab.
 * It opens with the whole name selected, so that typing replaces it. Enter and leaving the field keep what was typed,
 * and Escape gives up on it.
 * It is as wide as the button it stands in for would be with what is typed, between a least and a greatest width,
 * so nothing beside it moves when it opens or closes: a click on what is beside it lands where it was aimed.
 *
 * @param props - The document name props
 * @returns The rendered field
 */
function DocumentName(props: IDocumentNameProps): JSX.Element {
  const { name, fills = false, onCommit, onCancel } = props;
  const [value, setValue] = useState(name);
  const doneRef = useRef(false);

  /**
   * @description
   * Tell the answer once: the field loses the focus as it goes away, which would otherwise answer a second time
   *
   * @param answer - What to call with the answer
   */
  const finish = (answer: () => void): void => {
    if (!doneRef.current) {
      doneRef.current = true;
      answer();
    }
  };

  /**
   * @description
   * Keep what is typed
   *
   * @param event - The change of the field
   */
  const onChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setValue(event.target.value);
  };

  /**
   * @description
   * Select the whole name when the field opens
   *
   * @param event - The focus the field takes
   */
  const onFocus = (event: FocusEvent<HTMLInputElement>): void => {
    event.target.select();
  };

  /**
   * @description
   * Keep the name on Enter, and give up on it on Escape.
   * Either key ends here: Enter would otherwise go on to click whatever takes the focus once the field is gone.
   * A key that only settles what an input method is composing is neither: it belongs to the letters being written.
   * Safari tells of such a key once the composing is over, and only its key code, 229, still says what it was.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Enter") {
      // As part of a shortcut the key is for the editor as well.
      if (isFieldEnter(event)) {
        event.preventDefault();
      }

      finish(() => onCommit(value, false));
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      finish(onCancel);
    }
  };

  return (
    <div className={cn("inline-grid", fills ? "w-full" : "max-w-64 min-w-16")}>
      {/* What is typed, set as the button sets the name, with the room its arrow takes: it gives the field its width. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 h-0 overflow-hidden border-x pr-[1.625rem] pl-2 text-sm font-medium whitespace-pre">
        {value}
      </span>

      <Input
        autoFocus
        aria-label="Document name"
        spellCheck={false}
        autoComplete="off"
        data-free-name=""
        value={value}
        className={cn("col-start-1 row-start-1 w-0 min-w-full font-medium", fills && "h-6 px-1.5 text-xs")}
        onChange={onChange}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        onBlur={() => finish(() => onCommit(value, true))}
      />
    </div>
  );
}

export default DocumentName;
