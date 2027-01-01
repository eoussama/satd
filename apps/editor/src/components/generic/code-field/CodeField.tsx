import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPawnFieldView } from "../../../core/types/code.type.ts";
import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { copyMark } from "../../../core/code/note.helper.ts";
import { attachPawn } from "../../../core/code/pawn-field.helper.ts";
import { isFocusFree } from "../../../core/dialog/focus.helper.ts";
import MarkIcons from "../../layers/mark-icons/MarkIcons.tsx";



/**
 * @description
 * The field of the code editor, made with the editor of code. It is loaded once it shows first, and takes the focus as it does,
 * for it is what a dialog that holds it is opened for.
 *
 * @param props - The code editor props
 * @returns The rendered field
 */
function CodeField(props: ICodeEditorProps): JSX.Element {
  const { label, placeholder, source, caret, marks, range, onChange } = props;
  const ref = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<TNullable<IPawnFieldView>>(null);

  const onEdit = useEffectEvent((next: string): void => onChange(next));

  const attach = useEffectEvent((parent: HTMLElement, icons: HTMLElement): IPawnFieldView => attachPawn(parent, {
    label,
    hint: placeholder,
    source,
    caret,
    drawMark: severity => copyMark(icons, severity),
    onChange: next => onEdit(next),
  }));

  useLayoutEffect(() => {
    if (ref.current === null || iconsRef.current === null) {
      return;
    }

    const field = attach(ref.current, iconsRef.current);

    fieldRef.current = field;

    // A dialog that opens with it gives it the focus. One that arrives later has it from the field that stood in for it, unless that lost it by then.
    if (isFocusFree(null)) {
      field.focus();
    }

    return () => {
      fieldRef.current = null;
      field.dispose();
    };
  }, []);

  useLayoutEffect(() => fieldRef.current?.update(source, marks), [source, marks]);
  useLayoutEffect(() => fieldRef.current?.light(range), [range]);

  return (
    <>
      <div ref={ref} data-slot="code-field" className="min-h-0 flex-1 overflow-hidden" />
      <MarkIcons ref={iconsRef} />
    </>
  );
}

export default CodeField;
