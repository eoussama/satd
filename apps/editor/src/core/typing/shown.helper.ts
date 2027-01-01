import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";



/**
 * @description
 * The document that was made last to be drawn in place of the one there is, with what it was made of, or null before the first
 */
let last: TNullable<{ readonly document: IDocument; readonly id: string; readonly drawn: string; readonly shown: IDocument }> = null;

/**
 * @description
 * Read the document as it is drawn on the canvas. That is the document, but while a text is typed there that the client would put a message in place of:
 * that one is drawn without what is wrong with it, and so is every other that says the very same, as those do that take one setting of a prefab.
 * The letters, the frames and the layout all go by this one, and nothing else does: the code, the text and the issues are those of the document.
 *
 * @returns The document to draw, which is the very one there is where nothing is left out, and the same one as the last time where nothing changed
 */
export function readShownDocument(): IDocument {
  const document = useDocumentStore.getState().history.present.state;
  const { typed } = useTypingStore.getState();

  if (typed === null || typed.drawn === null) {
    return document;
  }

  const { drawn, id } = typed;

  if (last === null || last.document !== document || last.id !== id || last.drawn !== drawn) {
    const said = document.textdraws.find(textdraw => textdraw.id === id)?.text;

    last = { document, id, drawn, shown: { ...document, textdraws: document.textdraws.map(textdraw => textdraw.text === said ? { ...textdraw, text: drawn } : textdraw) } };
  }

  return last.shown;
}
