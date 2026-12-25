import type { TNullable } from "@eoussama/core";

import { validateDocument } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { VALIDATION_DELAY } from "../consts/issue.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findLayoutIssues } from "./layout.helper.ts";
import { findPreviewIssues } from "./preview.helper.ts";



/**
 * @description
 * Keep the issues store told of what is wrong with the document, with no component in between.
 * The document is validated by the model a moment after it last changed, and not as it changes:
 * a letter typed or a step of a drag only starts the wait anew, so nothing is validated in the middle of either.
 * After what the model says comes what only the layout of the document knows: which pictures the game has no texture
 * slot left for. That depends on which TextDraws are shown, so hiding one or showing it again validates as a change does.
 * Last comes what the user's own game has to say of the model previews, which is known a moment after each is rendered.
 * The document as it is when the watching starts is validated at once.
 *
 * @param delay - How long the document has to stay as it is before it is validated, in milliseconds
 * @returns Stops the watching, and gives up on a validation that was waiting
 */
export function watchIssues(delay: number = VALIDATION_DELAY): () => void {
  let timer: TNullable<ReturnType<typeof setTimeout>> = null;

  /**
   * @description
   * Validate the document as it is now, and tell the issues store
   */
  const validate = (): void => {
    timer = null;

    const document = useDocumentStore.getState().history.present.state;

    useIssuesStore.getState().report([
      ...validateDocument(document),
      ...findLayoutIssues(readScreenLayout(), document.textdraws.map(textdraw => textdraw.id)),
      ...findPreviewIssues(document.textdraws, usePreviewStore.getState().notes),
    ]);
  };

  /**
   * @description
   * Validate the document a moment from now, unless something else changes before that
   */
  const wait = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
    }

    timer = setTimeout(validate, delay);
  };

  const unsubscribe = useDocumentStore.subscribe((state, previous) => {
    if (state.history.present.state !== previous.history.present.state || state.hidden !== previous.hidden) {
      wait();
    }
  });
  const forget = usePreviewStore.subscribe(wait);

  validate();

  return () => {
    unsubscribe();
    forget();

    if (timer !== null) {
      clearTimeout(timer);
    }
  };
}
