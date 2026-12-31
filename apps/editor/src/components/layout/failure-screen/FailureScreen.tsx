import type { JSX } from "react";

import type { IFailureScreenProps } from "../../../core/types/props/failure-screen.props.type.ts";

import { toError } from "@eoussama/core";
import { useEffect, useId, useRef } from "react";
import { goOnKeeping, loadAgain, loadEmpty } from "../../../core/app/failure.helper.ts";
import { REPOSITORY_URL } from "../../../core/consts/about.const.ts";
import { isKeyboardWorked, watchKeyboard, workKeyboard } from "../../../core/utils/keyboard.ts";



/**
 * @description
 * What a link and a button have in common, which look as the buttons of a dialog do
 */
const BUTTON_CLASS = "inline-flex h-7 shrink-0 items-center justify-center rounded-md border px-2.5 text-sm font-medium whitespace-nowrap transition-colors select-none focus-frame";

/**
 * @description
 * What stands in the window in place of the editor once that could not be drawn: that something went wrong and what, that what was saved is kept,
 * and the ways on, which are to reload the page, to do so with an empty project where the one that is on stops it every time,
 * and to report it where the code of the editor is kept.
 *
 * It is made of nothing the editor is made of but the style sheet and its words: a component that failed there would fail here again.
 * It has the look the page had. The first button has the focus, and a screen reader is told of the screen with it.
 * The projects go on being kept while it shows.
 *
 * @param props - The failure screen props
 * @returns The rendered screen
 */
function FailureScreen(props: IFailureScreenProps): JSX.Element {
  const { error } = props;
  const againRef = useRef<HTMLButtonElement>(null);
  const textId = useId();

  useEffect(() => goOnKeeping(), []);

  useEffect(() => {
    const isWorked = isKeyboardWorked();
    const stop = watchKeyboard();

    workKeyboard(isWorked);
    againRef.current?.focus();

    return stop;
  }, []);

  return (
    <main className="flex h-full overflow-y-auto p-4">
      <div
        role="alertdialog"
        aria-labelledby={`${textId}-title`}
        aria-describedby={`${textId}-message`}
        className="m-auto grid w-full max-w-md gap-4 rounded-xl border border-edge bg-popover p-4 text-sm text-popover-foreground shadow-md"
      >
        <div className="flex flex-col gap-1.5">
          <h1 id={`${textId}-title`} className="leading-5 font-semibold">Something went wrong</h1>
          <p id={`${textId}-message`} className="text-pretty text-muted-foreground">The editor stopped. What was saved is kept in this browser, and shows again once the page is reloaded. If that stops it again, open an empty project: yours stays on its tab.</p>
        </div>

        <p className="line-clamp-3 rounded-md bg-stage px-2 py-1.5 font-mono text-xs wrap-anywhere text-muted-foreground select-text">{toError(error).message}</p>

        <div className="flex flex-wrap justify-end gap-2">
          <a tabIndex={0} className={`${BUTTON_CLASS} border-input hover:bg-muted active:bg-accent`} href={REPOSITORY_URL} target="_blank" rel="noreferrer">Report it on GitHub</a>
          <button type="button" tabIndex={0} className={`${BUTTON_CLASS} border-input hover:bg-muted active:bg-accent`} onClick={() => void loadEmpty()}>Open an empty project</button>
          <button ref={againRef} type="button" tabIndex={0} className={`${BUTTON_CLASS} border-transparent bg-primary-fill text-primary-foreground [--frame-offset:2px] hover:bg-primary-fill/90 active:bg-primary-fill/82`} onClick={() => void loadAgain()}>Reload</button>
        </div>
      </div>
    </main>
  );
}

export default FailureScreen;
