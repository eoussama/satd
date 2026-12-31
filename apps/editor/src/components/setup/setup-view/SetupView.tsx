import type { JSX, KeyboardEvent, MouseEvent } from "react";

import { useEffect, useLayoutEffect, useRef } from "react";
import { GAME_TAKEN, SETUP_PAGES } from "../../../core/consts/setup.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { ESetupPage } from "../../../core/enums/setup-page.enum.ts";
import { hasFonts } from "../../../core/game/summary.helper.ts";
import { endSetup } from "../../../core/setup/setup.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";
import { DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import SetupChoices from "../setup-choices/SetupChoices.tsx";
import SetupGame from "../setup-game/SetupGame.tsx";



/**
 * @description
 * Keep a key that is held from pressing what has the focus again and again: the page turns with the first press, and the button of the next one would be pressed as well
 *
 * @param event - The key press
 */
function pressOnce(event: KeyboardEvent): void {
  if (event.repeat && event.key === "Enter") {
    event.preventDefault();
  }
}

/**
 * @description
 * End the setup with the button at the end of its last page. The second click of a double click on the button of the first page lands on that one, and is none of its own.
 *
 * @param event - The click
 */
function end(event: MouseEvent): void {
  if (event.detail < 2) {
    endSetup();
  }
}

/**
 * @description
 * What the setup shows: what the editor asks on its first page, and the game's folder on the second, each under its title and with the ways on, back and out of it.
 * The two are as tall as each other, so the buttons stay where they are, and what each asks scrolls where the window is low.
 * A folder that is dropped while the first shows turns the page, which says how far it is read.
 *
 * What goes on has the focus first, so Enter alone goes through all of it: on the second page that is what picks the folder, and what ends the setup once the files are read.
 * It has the focus again whenever what had it goes away with what it was pressed for.
 *
 * @returns The rendered setup
 */
function SetupView(): JSX.Element {
  const page = useDialogStore(state => state.setupPage);
  const isReading = useGameStore(state => state.reading !== null);
  const isTaken = useGameStore(state => state.reading === null && hasFonts(state.game));
  const headRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);
  const isGame = page === ESetupPage.GAME;
  const { hint, place, spokenPlace, title } = SETUP_PAGES[page];
  const shown = !isGame ? "asked" : isReading ? "read" : isTaken ? "taken" : "wanted";
  const shownRef = useRef(shown);

  useEffect(() => useGameStore.subscribe(({ reading }, { reading: last }) => {
    if (reading !== null && last === null) {
      useDialogStore.getState().turnSetup(ESetupPage.GAME);
    }
  }), []);

  useLayoutEffect(() => {
    const last = shownRef.current;

    if (shown === last) {
      return;
    }

    shownRef.current = shown;

    const { activeElement } = document;
    const isTurned = (shown === "asked") !== (last === "asked");
    // The page itself or the dialog has it once what had it is gone.
    const isLost = activeElement === null || activeElement.contains(headRef.current) || activeElement === endRef.current;
    // The command menu can lie over the setup, and keeps it then.
    const isLeft = isTurned && headRef.current?.closest("[role=dialog]")?.contains(activeElement) === true;
    const first = findFirstFocus();

    if ((isLost || isLeft) && first instanceof HTMLElement) {
      first.focus();
    }

    if (isTurned) {
      useAnnounceStore.getState().say(SETUP_PAGES[page].said);
    }

    if (shown === "taken" && last === "read") {
      useAnnounceStore.getState().say(GAME_TAKEN);
    }
  }, [page, shown]);

  return (
    <div className="contents" onKeyDownCapture={pressOnce}>
      <div ref={headRef} className="flex min-h-12 shrink-0 items-center gap-2 border-b px-5 py-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-xs text-pretty">{hint}</DialogDescription>
        </div>

        <span aria-hidden="true" className="shrink-0 text-xs text-muted-foreground tabular-nums">{place}</span>
        <span className="sr-only">{spokenPlace}</span>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] *:col-start-1 *:row-start-1 *:overflow-y-auto">
        <div inert={isGame} className={cn(isGame && "invisible")}><SetupChoices /></div>
        {isGame && <div><SetupGame /></div>}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3">
        {isGame
          ? <Button key="back" variant="ghost" className="-ms-1" onClick={() => useDialogStore.getState().turnSetup(ESetupPage.CHOICES)}>Back</Button>
          : <Button key="skip" variant="ghost" className="-ms-1" onClick={endSetup}>Skip</Button>}

        {isGame
          ? <Button key="end" ref={endRef} data-first-focus={isReading || isTaken || undefined} variant={isTaken ? "default" : "outline"} onClick={end}>{isTaken ? "Done" : "Later"}</Button>
          : <Button key="next" data-first-focus onClick={() => useDialogStore.getState().turnSetup(ESetupPage.GAME)}>Next</Button>}
      </div>
    </div>
  );
}

export default SetupView;
