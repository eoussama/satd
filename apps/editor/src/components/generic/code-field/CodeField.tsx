import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPawnFieldView } from "../../../core/types/code.type.ts";
import type { ICodeEditorProps } from "../../../core/types/props/code-editor.props.type.ts";

import { ESeverity } from "@satd/model";
import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { attachPawn } from "../../../core/code/pawn-field.helper.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";



/**
 * @description
 * The field of the code editor, made with the editor of code. It is loaded once it shows first, and takes the focus as it does,
 * for it is what a dialog that holds it is opened for.
 * The icons of its marks are rendered once, out of sight, and copied beside the lines.
 *
 * @param props - The code editor props
 * @returns The rendered field
 */
function CodeField(props: ICodeEditorProps): JSX.Element {
  const { label, placeholder, source, marks, range, onChange } = props;
  const ref = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<TNullable<IPawnFieldView>>(null);

  const onEdit = useEffectEvent((next: string): void => onChange(next));

  const attach = useEffectEvent((parent: HTMLElement, icons: HTMLElement): IPawnFieldView => attachPawn(parent, {
    label,
    hint: placeholder,
    source,
    drawMark: severity => icons.children[severity === ESeverity.ERROR ? 0 : 1]!.cloneNode(true),
    onChange: next => onEdit(next),
  }));

  useLayoutEffect(() => {
    if (ref.current === null || iconsRef.current === null) {
      return;
    }

    const field = attach(ref.current, iconsRef.current);

    fieldRef.current = field;
    field.focus();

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

      <div ref={iconsRef} hidden>
        <IssueMark severity={ESeverity.ERROR} />
        <IssueMark severity={ESeverity.WARNING} />
      </div>
    </>
  );
}

export default CodeField;
