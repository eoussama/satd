import type { ClipboardEvent, JSX, SyntheticEvent } from "react";

import type { ICodeDraftProps } from "../../../core/types/props/code-draft.props.type.ts";

import { useLayoutEffect, useRef } from "react";
import { toPlainScript } from "../../../core/character/code.helper.ts";
import { toUnfenced } from "../../../core/character/fence.helper.ts";



/**
 * @description
 * The field that stands where Pawn code is typed while the editor of code is on its way, so that nothing that is typed or pasted meanwhile is lost.
 * The code is where that one will have it, plain, and so is the caret. What is pasted is taken for what is meant by it, as it is there.
 *
 * @param props - The code draft props
 * @returns The rendered field
 */
function CodeDraft(props: ICodeDraftProps): JSX.Element {
  const { label, placeholder, source, caret, onChange } = props;
  const ref = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef(caret);

  // It can stand in the place of another one like it, whose caret it goes on with.
  useLayoutEffect(() => ref.current?.setSelectionRange(caretRef.current, caretRef.current), []);

  /**
   * @description
   * Tell what the field holds, and where the caret is
   *
   * @param event - What was done in the field
   */
  const tell = (event: SyntheticEvent<HTMLTextAreaElement>): void => {
    const { selectionEnd, value } = event.currentTarget;

    onChange(value, selectionEnd);
  };

  /**
   * @description
   * Put what is pasted in the field, as what is meant by it when a page or a chat changed it
   *
   * @param event - The paste
   */
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>): void => {
    const { currentTarget: field, clipboardData } = event;
    const text = toPlainScript(toUnfenced(clipboardData.getData("text/plain"))).replaceAll(/\r\n?/g, "\n");

    event.preventDefault();

    if (text !== "") {
      field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");
      tell(event);
    }
  };

  return (
    <textarea
      ref={ref}
      data-slot="code-draft"
      dir="ltr"
      data-first-focus
      aria-label={label}
      placeholder={placeholder}
      value={source}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      wrap="off"
      className="min-h-0 flex-1 resize-none bg-stage py-2 pr-4 pl-14.5 font-mono text-xs/[18px] text-foreground placeholder:text-muted-foreground outline-none in-data-keyboard:focus-frame [--frame-offset:-2px]"
      onChange={tell}
      onSelect={tell}
      onPaste={onPaste}
    />
  );
}

export default CodeDraft;
