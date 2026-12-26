import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { TSide } from "../../../core/enums/side.enum.ts";
import type { IMenuPanelProps } from "../../../core/types/props/menu-panel.props.type.ts";

import { createElement, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { returnFocus } from "../../../core/command-menu/field.helper.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { whenIdle } from "../../../core/utils/idle.ts";
import { useLoadedComponent } from "../../../hooks/loaded-component.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadFailure from "../../generic/load-failure/LoadFailure.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * Load what the menu holds, with everything it lists, and make that ready to be searched
 *
 * @returns A promise that settles with it
 */
async function loadPanel(): Promise<typeof import("../menu-panel/MenuPanel.tsx")> {
  const [panel, { prepareMenu }] = await Promise.all([import("../menu-panel/MenuPanel.tsx"), import("../../../core/command-menu/prepare.helper.ts")]);

  prepareMenu();

  return panel;
}

/**
 * @description
 * The command menu, over the editor: a field that finds everything the editor does, sets and has, from the keyboard alone.
 * It opens near the top of the window, over the canvas, which it does not dim: what is set from it can be seen there.
 * It moves to a side for that where it would cover it.
 * - What it holds is loaded while the browser has nothing else to do, or as it is first opened. Until it is there the field takes
 *   what is typed, so that no letter is lost, or runs a command as it would over the canvas.
 * - Closing it gives the focus back to what had it, unless what was done from it has the focus somewhere else.
 * - What was done is told to whoever does not see it, here, where the menu being gone does not take the words with it.
 *
 * @returns The rendered menu
 */
function CommandMenu(): JSX.Element {
  const open = useDialogStore(state => state.menu);
  const [ready, setReady] = useState(false);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState("");
  const [aside, setAside] = useState<TNullable<TSide>>(null);
  const { component, failed, retry } = useLoadedComponent<IMenuPanelProps>(loadPanel, open || ready);
  const onSay = useCallback((message: string) => setSaid(message), []);

  useEffect(() => whenIdle(() => setReady(true)), []);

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
      <Dialog
        open={open}
        onOpenChange={next => !next && useDialogStore.getState().closeMenu()}
        onOpenChangeComplete={isOpen => !isOpen && setTyped("")}
      >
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

          {component !== null
            ? createElement(component, { start: typed, onSay, onAside: setAside })
            : (
                <div className="flex min-h-11 flex-col justify-center gap-3 p-1.5">
                  <Input aria-label="Command menu" spellCheck={false} autoComplete="off" value={typed} className="border-transparent bg-transparent" onChange={event => setTyped(event.target.value)} />
                  {failed && <div className="flex pb-4"><LoadFailure what="The command menu" onRetry={retry} /></div>}
                </div>
              )}
        </DialogContent>
      </Dialog>

      <p aria-live="polite" className="sr-only">{said}</p>
    </>
  );
}

export default CommandMenu;
