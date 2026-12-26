import type { TScope } from "@satd/model";

import type { IDocumentState } from "../types/state/document-state.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";



/**
 * @description
 * Check if every TextDraw of a scope is hidden in the editor
 *
 * @param state - The state of the document
 * @param scope - The scope
 * @returns True if the scope has TextDraws and all of them are hidden, false otherwise
 */
export function isScopeHidden(state: IDocumentState, scope: TScope): boolean {
  const own = state.history.present.state.textdraws.filter(textdraw => textdraw.scope === scope);

  return own.length > 0 && own.every(({ id }) => state.hidden.has(id));
}

/**
 * @description
 * Hide every TextDraw of a scope in the editor, or show them all again when they are all hidden already.
 * It is no step of the history: what is hidden is kept beside the document, which stays as it is.
 *
 * @param scope - The scope
 */
export function toggleScopeHidden(scope: TScope): void {
  const state = useDocumentStore.getState();
  const own = state.history.present.state.textdraws.filter(textdraw => textdraw.scope === scope);

  state.setHidden(own.map(({ id }) => id), !isScopeHidden(state, scope));
}
