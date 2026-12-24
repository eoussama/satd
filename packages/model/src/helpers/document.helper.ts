import type { IDocument, TDocumentInit } from "../types/index.ts";

import { DOCUMENT_VERSION } from "../consts/index.ts";



/**
 * @description
 * Create a document in the current version of the format.
 * The document keeps its own list of TextDraws, so adding to the list it is created from leaves it alone.
 *
 * @param init - The name of the document, and its TextDraws if it has any
 * @returns The document
 */
export function createDocument(init: TDocumentInit): IDocument {
  return {
    version: DOCUMENT_VERSION,
    name: init.name,
    textdraws: [...(init.textdraws ?? [])],
  };
}
