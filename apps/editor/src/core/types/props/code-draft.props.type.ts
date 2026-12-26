import type { ICodeEditorProps } from "./code-editor.props.type.ts";



/**
 * @description
 * Props of the CodeDraft component: what the field whose place it stands in is given of what is typed
 */
export interface ICodeDraftProps extends Pick<ICodeEditorProps, "caret" | "label" | "onChange" | "placeholder" | "source"> {}
