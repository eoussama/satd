import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { TSide } from "../../../core/enums/side.enum.ts";

import { useCallback, useLayoutEffect, useState } from "react";
import { returnFocus } from "../../../core/command-menu/field.helper.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import MenuPlace from "../menu-place/MenuPlace.tsx";



/**
 * @description
 * The command menu, over the editor: a field that finds everything the editor does, sets and has, from the keyboard alone.
 * It opens near the top of the window, over the canvas, which it does not dim: what is set from it can be seen there.
 * It moves to a side for that where it would cover it.
 * - What it holds is a part of the editor, which is loaded ahead, or as the menu is first opened.
 * - Closing it gives the focus back to what had it, unless what was done from it has the focus somewhere else.
 * - What was done is told to whoever does not see it, here, where the menu being gone does not take the words with it.
 *
 * @returns The rendered menu
 */
function CommandMenu(): JSX.Element {
  const open = useDialogStore(state => state.menu);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState("");
  const [aside, setAside] = useState<TNullable<TSide>>(null);
  const [opening, setOpening] = useState({ open, count: 0 });
  const onSay = useCallback((message: string) => setSaid(message), []);

  // It opens afresh each time, also so soon after it closed that what it held is still on the page.
  if (open !== opening.open) {
    setOpening({ open, count: opening.count + Number(open) });
    setTyped("");
  }

  // A dialog the menu was opened over does not show meanwhile, for the canvas to be seen. It goes on after, with what was typed in it.
  useLayoutEffect(() => void document.body.toggleAttribute("data-command-menu-open", open), [open]);

  // The menu gives the focus back as soon as it is told to close, before the next key: once the dialog knows that it is closing,
  // since it keeps the focus in it until then.
  useLayoutEffect(() => {
    if (open) {
      return () => queueMicrotask(returnFocus);
    }
  }, [open]);

  return (
    <>
      <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closeMenu()}>
        <DialogContent
          data-command-menu
          showCloseButton={false}
          finalFocus={false}
          overlayClassName="bg-transparent transition-none"
          className={cn(
            "top-14 flex w-148 transition-none in-data-command-menu-open:opacity-100 translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-[calc(100%-2rem)]",
            aside !== null && "w-86 translate-x-0",
            aside === ESide.LEFT && "left-2",
            aside === ESide.RIGHT && "right-2 left-auto",
          )}
        >
          <DialogTitle className="sr-only">Command menu</DialogTitle>
          <DialogDescription className="sr-only">Type to find anything the editor does or sets. The arrow keys go from one to the next, and Enter does it.</DialogDescription>

          <MenuPlace key={opening.count} start={typed} onSay={onSay} onAside={setAside} onType={setTyped} />
        </DialogContent>
      </Dialog>

      <p aria-live="polite" className="sr-only">{said}</p>
    </>
  );
}

export default CommandMenu;
