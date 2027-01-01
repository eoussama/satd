import type { JSX, MouseEvent } from "react";

import type { TSetupPage } from "../../../core/enums/setup-page.enum.ts";

import { t } from "@satd/language";
import { useEffect, useLayoutEffect, useRef } from "react";
import { GAME_TAKEN, SETUP_ORDER, SETUP_PAGES } from "../../../core/consts/setup.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { ESetupPage } from "../../../core/enums/setup-page.enum.ts";
import { hasFonts } from "../../../core/game/summary.helper.ts";
import { endSetup, watchSetup } from "../../../core/setup/end.helper.ts";
import { pressOnce } from "../../../core/setup/press.helper.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";
import { DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import SetupAssets from "../setup-assets/SetupAssets.tsx";
import SetupEditor from "../setup-editor/SetupEditor.tsx";
import SetupGame from "../setup-game/SetupGame.tsx";
import SetupStepper from "../setup-stepper/SetupStepper.tsx";



/**
 * @description
 * What each step asks
 */
const STEPS: Readonly<Record<TSetupPage, () => JSX.Element>> = {
  [ESetupPage.EDITOR]: SetupEditor,
  [ESetupPage.GAME]: SetupGame,
  [ESetupPage.ASSETS]: SetupAssets,
};

/**
 * @description
 * Make what a button does that goes on or back: nothing at the second click of a double click, which lands on the button that comes in its place, and is none of its own.
 *
 * @param act - What it does
 * @returns What to do at a click
 */
function onSingle(act: () => void): (event: MouseEvent) => void {
  return event => event.detail < 2 && act();
}

/**
 * @description
 * What the setup shows: its steps on top, what the one it is on is about and asks, and the ways on, back and out of it.
 * All of them are as tall as each other, so the buttons stay where they are, and what is between the two scrolls where the window is low.
 * A folder that is dropped at any other step brings up the one for the game's files, which says how far it is read.
 *
 * What goes on has the focus first, so Enter alone goes through all of it: at the last step that is what asks for the folder, and what ends the setup once the files are read.
 * It has the focus again whenever what had it goes away with what it was pressed for.
 *
 * @returns The rendered setup
 */
function SetupView(): JSX.Element {
  const page = useDialogStore(state => state.setupPage);
  const isReading = useGameStore(state => state.reading !== null);
  const isTaken = useGameStore(state => state.reading === null && hasFonts(state.game));
  const bodyRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);
  const isLast = page === ESetupPage.ASSETS;
  const { hint, title } = SETUP_PAGES[page];
  const Step = STEPS[page];
  const at = SETUP_ORDER.indexOf(page);
  const shown = !isLast ? page : isReading ? "read" : isTaken ? "taken" : page;
  const shownRef = useRef({ page, shown });

  /**
   * @description
   * Go to the step so many further on
   *
   * @param by - How many, less than nothing for back
   */
  const go = (by: number): void => {
    useDialogStore.getState().turnSetup(SETUP_ORDER[at + by] ?? page);
  };

  useEffect(() => watchSetup(), []);

  useEffect(() => useGameStore.subscribe(({ reading }, { reading: last }) => {
    if (reading !== null && last === null) {
      useDialogStore.getState().turnSetup(ESetupPage.ASSETS);
    }
  }), []);

  useLayoutEffect(() => {
    const last = shownRef.current;

    if (shown === last.shown) {
      return;
    }

    shownRef.current = { page, shown };

    const { activeElement } = document;
    const isTurned = page !== last.page;
    // The page itself or the dialog has it once what had it is gone.
    const isLost = activeElement === null || activeElement.contains(bodyRef.current) || activeElement === endRef.current;
    // The command menu can lie over the setup, and keeps it then.
    const isLeft = isTurned && bodyRef.current?.closest("[role=dialog]")?.contains(activeElement) === true;
    const first = findFirstFocus();

    if ((isLost || isLeft) && first instanceof HTMLElement) {
      first.focus();
    }

    if (isTurned) {
      useAnnounceStore.getState().say(SETUP_PAGES[page].said);
    }

    if (shown === "taken" && last.shown === "read") {
      useAnnounceStore.getState().say(GAME_TAKEN);
    }
  }, [page, shown]);

  return (
    <div className="contents" onKeyDownCapture={pressOnce}>
      <SetupStepper />

      <div key={page} ref={bodyRef} data-slot="setup-body" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-2.5 *:shrink-0">
        <div className="flex flex-col">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-xs text-pretty">{hint}</DialogDescription>
        </div>

        <Step />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t px-5 py-3">
        {!isLast && <Button key="skip" variant="ghost" className="-ms-2.75" onClick={() => endSetup(false)}>{t("setup.setupView.skip")}</Button>}
        <span className="flex-1" />
        {at > 0 && <Button key="back" variant="ghost" onClick={onSingle(() => go(-1))}>{t("setup.setupView.back")}</Button>}

        {isLast
          ? <Button key="end" ref={endRef} data-first-focus={isReading || isTaken || undefined} variant={isTaken ? "default" : "outline"} onClick={onSingle(() => endSetup(true))}>{isTaken ? t("setup.setupView.done") : t("setup.setupView.later")}</Button>
          : <Button key="next" data-first-focus onClick={onSingle(() => go(1))}>{t("setup.setupView.next")}</Button>}
      </div>
    </div>
  );
}

export default SetupView;
