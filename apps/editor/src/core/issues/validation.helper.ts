import type { TNullable } from "@eoussama/core";

import { validateDocument } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { VALIDATION_DELAY } from "../consts/issue.const.ts";



/**
 * @description
 * Keep the issues store told of what is wrong with the document, with no component in between.
 * The document is validated by the model a moment after it last changed, and not as it changes:
 * a letter typed or a step of a drag only starts the wait anew, so nothing is validated in the middle of either.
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
    useIssuesStore.getState().report(validateDocument(useDocumentStore.getState().history.present.state));
  };

  const unsubscribe = useDocumentStore.subscribe((state, previous) => {
    if (state.history.present.state === previous.history.present.state) {
      return;
    }

    if (timer !== null) {
      clearTimeout(timer);
    }

    timer = setTimeout(validate, delay);
  });

  validate();

  return () => {
    unsubscribe();

    if (timer !== null) {
      clearTimeout(timer);
    }
  };
}
