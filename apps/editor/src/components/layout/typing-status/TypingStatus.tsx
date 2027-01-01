import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useTypingStore } from "../../../state/typing.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";



/**
 * @description
 * What there is to know while a text is typed right on the canvas, in the status bar, in the place of what is selected: what the code at the caret does,
 * or what is wrong with the text, and after it what to do about it. In a narrow window the end of it is cut, and what comes first is what is cut last.
 *
 * @returns The rendered words, or null while nothing is typed
 */
function TypingStatus(): TNullable<JSX.Element> {
  const hint = useTypingStore(state => state.hint);

  return hint === null
    ? null
    : (
        <div data-slot="typing-status" className="ms-2 flex min-w-0 items-center gap-1.5">
          <KindIcon kind={ETextDrawKind.TEXT} className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate text-foreground" title={hint.first}>{hint.first}</span>
          <span className="min-w-0 shrink-100000 truncate max-lg:hidden" title={hint.more}>{hint.more}</span>
        </div>
      );
}

export default TypingStatus;
