import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { ILayerNameProps } from "../../../core/types/props/layer-name.props.type.ts";

import { useId, useRef, useState } from "react";
import { checkName, renameTextDraw } from "../../../core/textdraw/name.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The field a TextDraw is renamed in, where its name stands in its row of the list of layers.
 * It opens with the whole name selected, so that typing replaces it. Enter and leaving the field keep what was typed,
 * as one step, and Escape gives up on it. A name the TextDraw cannot take, as one no Pawn variable can have or the name of another TextDraw,
 * is said to be wrong as it is typed, with why: Enter then keeps the field open, and leaving it gives up.
 * The keys typed in it are its own, and never reach the list.
 *
 * @param props - The layer name props
 * @returns The rendered field
 */
function LayerName(props: ILayerNameProps): JSX.Element {
  const { id, name, onClose } = props;
  const [value, setValue] = useState(name);
  const doneRef = useRef(false);
  const problemId = useId();
  const problem = value === name ? null : checkName(useDocumentStore.getState().history.present.state, id, value);

  /**
   * @description
   * End the renaming once: the field loses the focus as it goes away, which would otherwise end it a second time
   *
   * @param keep - Whether what was typed is kept
   * @param left - Whether the field was left for something else
   */
  const finish = (keep: boolean, left: boolean): void => {
    if (doneRef.current) {
      return;
    }

    doneRef.current = true;

    if (keep) {
      useDocumentStore.getState().change("Rename", document => renameTextDraw(document, id, value));
    }

    onClose(left);
  };

  /**
   * @description
   * Keep the name on Enter when the TextDraw can take it, and give up on it on Escape.
   * A key that only settles what an input method is composing is neither.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    event.stopPropagation();

    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      if (problem === null) {
        finish(true, false);
      }
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      finish(false, false);
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Input
        autoFocus
        aria-label="TextDraw name"
        aria-invalid={problem !== null || undefined}
        aria-describedby={problem === null ? undefined : problemId}
        spellCheck={false}
        autoComplete="off"
        value={value}
        className="-ml-1 h-6 w-[calc(100%+0.25rem)] px-1 text-xs font-medium"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={() => finish(problem === null, true)}
      />

      {problem !== null && (
        <p id={problemId} role="alert" className="absolute top-full -left-1 z-10 mt-1 w-max max-w-[calc(100%+3rem)] rounded-md border border-destructive/60 bg-popover px-2 py-1 text-xs text-destructive shadow-md">
          {problem}
        </p>
      )}
    </div>
  );
}

export default LayerName;
