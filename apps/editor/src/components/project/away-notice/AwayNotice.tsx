import type { TNullable } from "@eoussama/core";
import type { TTextKey } from "@satd/language";
import type { JSX } from "react";

import type { TAway } from "../../../core/enums/away.enum.ts";

import { t } from "@satd/language";
import { useEffect, useId, useRef } from "react";
import { EAway } from "../../../core/enums/away.enum.ts";
import { goOnHere, saveLeftover } from "../../../core/project/handover.helper.ts";
import { closeTab } from "../../../core/tabs/closing.helper.ts";
import { pinTab } from "../../../core/tabs/pin.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What is said of each reason this window does not edit its project, before the name of the project is put to it
 */
const REASONS: Readonly<Record<TAway, readonly [title: TTextKey, message: string]>> = {
  [EAway.ELSEWHERE]: [
    "project.nameIsOpenInAnotherWindow",
    t("project.oneWindowEditsAProjectAtA"),
  ],
  [EAway.TAKEN]: [
    "project.nameIsOpenInAnotherWindowNow",
    t("project.itWasTakenOverThereWithEvery"),
  ],
  [EAway.UNKEPT]: [
    "project.nameIsOpenInAnotherWindowNow",
    t("project.itWasTakenOverThereWithoutThe"),
  ],
};

/**
 * @description
 * What lies over the editor while another window has the project this one shows: that it does, what became of the changes made here,
 * and the ways on, which are to take the project over, or to leave it to the other window. There is no closing it:
 * nothing that would be done under it would be kept. The tabs of the other projects lie over it, and the keys that go to one still do:
 * only this project is another window's.
 *
 * Whatever was open over the editor was about the project, and closes as this comes up.
 *
 * @returns The rendered notice, or null while this window edits its project
 */
function AwayNotice(): TNullable<JSX.Element> {
  const away = useProjectStore(state => state.away);
  const id = useProjectStore(state => state.id);
  const name = useDocumentStore(state => state.history.present.state.name);
  const isTabbed = useTabsStore(state => state.tabs.length > 1);
  const isPinned = useTabsStore(state => state.tabs.some(tab => tab.id === id && tab.isPinned));
  const goRef = useRef<HTMLButtonElement>(null);
  const textId = useId();

  useEffect(() => {
    if (away !== null) {
      const { closeCustoms, closeDialog, closeMenu, closeSettings } = useDialogStore.getState();

      closeMenu(false);
      closeDialog();
      closeCustoms();
      closeSettings();
      goRef.current?.focus();
    }
  }, [away, id]);

  /**
   * @description
   * Leave the project to the other window, with its tab. One that is pinned is unpinned first, which the button says.
   */
  const onClose = (): void => {
    pinTab(id, false);
    void closeTab();
  };

  if (away === null) {
    return null;
  }

  const [title, message] = REASONS[away];

  return (
    <div data-area="away" className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-veil p-4">
      <div
        role="alertdialog"
        aria-labelledby={`${textId}-title`}
        aria-describedby={`${textId}-message`}
        data-away={away}
        data-shortcuts=""
        className="grid w-full max-w-sm gap-4 rounded-xl border border-edge bg-popover p-4 text-sm text-popover-foreground shadow-md"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id={`${textId}-title`} className="leading-5 font-semibold wrap-anywhere">{t(title, { name })}</h2>
          <p id={`${textId}-message`} className="text-pretty text-muted-foreground">{message}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {away === EAway.UNKEPT
            ? (
                <>
                  <Button variant="outline" onClick={() => void goOnHere()}>{t("project.goOnWithoutThem")}</Button>
                  <Button ref={goRef} onClick={() => void saveLeftover()}>{t("project.saveToAFile")}</Button>
                </>
              )
            : (
                <>
                  <Button variant="outline" onClick={onClose}>{isPinned ? t("project.unpinAndCloseTab") : isTabbed ? t("project.awayNotice.closeTab") : t("project.awayNotice.newProject")}</Button>
                  <Button ref={goRef} onClick={() => void goOnHere()}>{t("project.goOnHere")}</Button>
                </>
              )}
        </div>
      </div>
    </div>
  );
}

export default AwayNotice;
