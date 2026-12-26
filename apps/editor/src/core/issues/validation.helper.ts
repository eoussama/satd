import type { TNullable } from "@eoussama/core";

import { validateDocument } from "@satd/model";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { showHidden } from "../character/describe.helper.ts";
import { VALIDATION_DELAY } from "../consts/issue.const.ts";
import { NAMES_PART } from "../consts/part.const.ts";
import { findLostCustoms } from "../custom/entry.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { toSentTextDraw } from "../textdraw/sent.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { findClickIssues } from "./click.helper.ts";
import { findLayoutIssues } from "./layout.helper.ts";
import { findPreviewIssues } from "./preview.helper.ts";
import { findScriptNotes, withoutComputedSprites } from "./script.helper.ts";
import { findSpriteNotes } from "./sprite.helper.ts";
import { findTextIssues } from "./text.helper.ts";



/**
 * @description
 * Keep the issues store told of what is wrong with the document, with no component in between.
 * The document is validated by the model a moment after it last changed, and not as it changes:
 * a letter typed only starts the wait anew, and a drag on the canvas is waited out, so nothing is validated in the middle of either.
 * It is validated as it is written for the server, since that is what the server and the game get to see of it.
 * After what the model says come the names the includes of a script have already and the texts that are clicked far beside where they show,
 * which it does not know of, and then what only the layout of the document knows: which pictures the game has no texture
 * slot left for. That depends on which TextDraws are shown, so hiding one or showing it again validates as a change does.
 * Then comes what the user's own game has to say of the model previews, which is known a moment after each is rendered,
 * and last what is good to know of the texts, of the sprites the game draws solid, which is known of most once their textures were read,
 * and of what the script a TextDraw was imported from computes.
 * The document as it is when the watching starts is validated at once. What was found of a project goes with its tab,
 * and is found again only once something of it changes.
 *
 * @param delay - How long the document has to stay as it is before it is validated, in milliseconds
 * @returns Stops the watching, and gives up on a validation that was waiting
 */
export function watchIssues(delay: number = VALIDATION_DELAY): () => void {
  let timer: TNullable<ReturnType<typeof setTimeout>> = null;
  let isStopped = false;
  let known = { document: useDocumentStore.getState(), notes: usePreviewStore.getState().notes, settings: useExportStore.getState().settings, revision: useGameStore.getState().revision };

  /**
   * @description
   * Validate the document as it is now, and tell the issues store
   */
  const validate = (): void => {
    timer = null;

    const document = useDocumentStore.getState().history.present.state;
    const { settings } = useExportStore.getState();

    useIssuesStore.getState().report([
      ...withoutComputedSprites(validateDocument({ ...document, textdraws: document.textdraws.map(toSentTextDraw) }), document.textdraws, settings),
      ...NAMES_PART.get()?.findNameIssues(document.textdraws) ?? [],
      ...findClickIssues(document.textdraws),
      ...findLayoutIssues(readScreenLayout(), document.textdraws.map(textdraw => textdraw.id)),
      ...findPreviewIssues(document.textdraws, usePreviewStore.getState().notes, findLostCustoms(useCustomStore.getState().statuses)),
      ...findTextIssues(document.textdraws),
      ...findSpriteNotes(readScreenLayout().list, document.textdraws),
      ...findScriptNotes(document.textdraws, settings),
    ].map(issue => ({ ...issue, message: showHidden(issue.message) })));
  };

  /**
   * @description
   * Validate a moment from now when the document, what is hidden of it, what is known of its previews or how it is exported is not what it was,
   * unless something else changes before that. What a drag changes, and what is found out during one, counts once it ends.
   */
  const follow = (): void => {
    const document = useDocumentStore.getState();
    const { notes } = usePreviewStore.getState();
    const { settings } = useExportStore.getState();
    const { revision } = useGameStore.getState();
    const isSame = document.history.present.state === known.document.history.present.state && document.hidden === known.document.hidden && notes === known.notes && settings === known.settings && revision === known.revision;

    if (isSame || useToolStore.getState().held !== null) {
      return;
    }

    known = { document, notes, settings, revision };

    if (timer !== null) {
      clearTimeout(timer);
    }

    timer = setTimeout(validate, delay);
  };

  const unsubscribes = [
    subscribeToSettledDocument(follow),
    usePreviewStore.subscribe(onceChanged(follow)),
    useExportStore.subscribe(onceChanged(follow)),
    useGameStore.subscribe(follow),
    keepWithTab("issues", {
      // What a validation was still waited for is not known yet, and is found as the project is gone back to.
      read: () => timer === null ? known : null,
      take: (kept) => {
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }

        known = kept ?? {
          document: useDocumentStore.getInitialState(),
          notes: usePreviewStore.getInitialState().notes,
          settings: useExportStore.getInitialState().settings,
          revision: useGameStore.getState().revision,
        };
      },
    }),
  ];

  validate();

  // They are loaded apart from the editor. The document as it is by then is validated with them.
  void NAMES_PART.load().then(([error]) => {
    if (error === null && !isStopped && timer === null && useToolStore.getState().held === null) {
      validate();
    }
  });

  return () => {
    isStopped = true;
    unsubscribes.forEach(unsubscribe => unsubscribe());

    if (timer !== null) {
      clearTimeout(timer);
    }
  };
}
