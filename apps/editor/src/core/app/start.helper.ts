import type { IPart } from "../types/part.type.ts";

import { wait } from "@eoussama/core";
import { isPreviewFont } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHelpStore } from "../../state/help.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { START_WAIT } from "../consts/loading.const.ts";
import { ANNOUNCE_PART, CATALOG_PART, ENGINE_PART, GAME_VIEW_PART, HELP_PART, HUD_PART, ISSUES_PART, LINK_PART, OPENING_PART, PALETTE_SECTION_PART, SCRIPT_PART, SELECTION_PART, TEMPLATES_PART, TEXT_PART } from "../consts/part.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { restoreGame } from "../game/game.helper.ts";
import { isAnyHudShown } from "../hud/parts.helper.ts";
import { isLinked } from "../link/address.helper.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import { restoreSession } from "../project/session.helper.ts";
import { isSetupDue, offerSetup } from "../setup/setup.helper.ts";
import { isAtStart } from "../start/shown.helper.ts";



/**
 * @description
 * List the parts of the editor that show as soon as it does, as the user left it: what finds the issues, whose number shows,
 * what tells a screen reader of changes, for the first of them to be told of, the properties of what is selected next,
 * the game view once there is a game to draw with, what paints the HUD while any of it shows, the palettes where there are any,
 * the names of the models of a document that has a preview, the field of the panel of the text when that is open, and what opens the link the page was opened with.
 * On a first use the setup is over the editor, and nobody gets to the first three before it is answered: it does not wait for them,
 * and they are the first that is loaded once it shows. Nor does the start page wait for what is of a project, none of which shows yet: it has the templates.
 * The help stays open over both.
 *
 * @param isFirst - Whether the editor asks how it is to start
 * @returns The parts
 */
function listShown(isFirst: boolean): ReadonlyArray<IPart<object>> {
  const { settings } = useSettingsStore.getState();
  const { state: document } = useDocumentStore.getState().history.present;

  const help = useHelpStore.getState().isOpen ? [HELP_PART] : [];

  if (isAtStart()) {
    return [...isFirst ? [] : [ANNOUNCE_PART, TEMPLATES_PART], ...help];
  }

  return [
    ...help,
    ...isFirst ? [] : [ISSUES_PART, ANNOUNCE_PART, SELECTION_PART],
    ...useGameStore.getState().game === null ? [] : [GAME_VIEW_PART],
    ...isAnyHudShown(settings.hud) ? [HUD_PART] : [],
    ...document.textdraws.some(textdraw => isPreviewFont(textdraw.font)) ? [CATALOG_PART] : [],
    ...document.palettes.length + usePaletteStore.getState().palettes.length === 0 ? [] : [PALETTE_SECTION_PART],
    ...isSheetShown(settings, ESheetTab.TEXT) ? [ENGINE_PART, TEXT_PART] : [],
    ...isSheetShown(settings, ESheetTab.PAWN) ? [SCRIPT_PART] : [],
    ...isLinked() ? [LINK_PART, OPENING_PART, ENGINE_PART] : [],
  ];
}

/**
 * @description
 * Bring everything back the editor is to show from the start, so that nothing of it changes under the eye a moment after it shows:
 *
 * - The project that was open, so that the editor never shows another one first. It is waited for however long it takes.
 * - What the browser kept of the user's game, so that the document never shows in outline first.
 * - The parts of the editor that show with those two, and are not loaded with the rest.
 * - The dialog that asks how the editor is to start, in a browser it was never used in. That is told before anything else, since all of this leaves something there.
 *
 * The last three only take the time they are given. A browser that keeps nothing, or does not answer, has the editor show all the same,
 * and what arrives later is taken when it does.
 *
 * @returns A promise that settles once the editor can show
 */
export async function prepareEditor(): Promise<void> {
  const isFirst = isSetupDue();
  let isLate = false;
  const late = wait(START_WAIT).then(() => {
    isLate = true;
  });
  const game = restoreGame();

  await restoreSession();

  // What the start page is made of goes by nothing of the game, and can be asked for along with it.
  const known = isAtStart() ? Promise.resolve() : game;
  const shown = known.then(async () => Promise.all(listShown(isFirst).map(async part => part.load())));

  await Promise.race([Promise.all([game, shown, isFirst ? offerSetup(() => isLate) : null]), late]);
}
