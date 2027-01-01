import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { IDocumentNameProps } from "../../../core/types/props/document-name.props.type.ts";

import { t } from "@satd/language";
import { useRef, useState } from "react";
import { isFieldLeft } from "../../../core/command-menu/field.helper.ts";
import { toProjectWord } from "../../../core/project/rename.helper.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field the project, or the prefab, is renamed in, where its name stands on its tab, which it fills.
 * It opens with the whole name selected, so that typing replaces it. Enter and leaving the field keep what was typed,
 * and Escape gives up on it.
 *
 * @param props - The document name props
 * @returns The rendered field
 */
function DocumentName(props: IDocumentNameProps): JSX.Element {
  const { name, onCommit, onCancel } = props;
  const [value, setValue] = useState(name);
  const word = useProjectStore(toProjectWord);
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
    <Input
      autoFocus
      aria-label={word === "prefab" ? t("layout.documentName.prefabName") : t("layout.documentName.projectName")}
      spellCheck={false}
      autoComplete="off"
      data-free-name=""
      value={value}
      className="h-6 px-1.5 text-xs font-medium"
      onChange={onChange}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onBlur={(event: FocusEvent<HTMLInputElement>) => finish(() => onCommit(value, isFieldLeft(event)))}
    />
  );
}

export default DocumentName;
