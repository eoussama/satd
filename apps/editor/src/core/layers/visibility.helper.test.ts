import type { TScope } from "@satd/model";

import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { isScopeHidden, toggleScopeHidden } from "./visibility.helper.ts";



/**
 * @description
 * Tell if every TextDraw of a scope is hidden now
 *
 * @param scope - The scope
 * @returns True if it has some and all are, false otherwise
 */
function isHidden(scope: TScope): boolean {
  return isScopeHidden(useDocumentStore.getState(), scope);
}

describe("hiding the TextDraws of a scope", () => {
  beforeEach(() => {
    for (const [id, scope] of [["a", EScope.GLOBAL], ["b", EScope.PLAYER], ["c", EScope.GLOBAL]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, scope })));
    }
  });

  it("should hide all of them and none of the other scope, and show them again", () => {
    toggleScopeHidden(EScope.GLOBAL);

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "c"]);
    expect([isHidden(EScope.GLOBAL), isHidden(EScope.PLAYER)]).toEqual([true, false]);

    toggleScopeHidden(EScope.GLOBAL);

    expect(useDocumentStore.getState().hidden.size).toBe(0);
  });

  it("should hide the others too when some are hidden already", () => {
    useDocumentStore.getState().setHidden(["c"], true);

    expect(isHidden(EScope.GLOBAL)).toBe(false);

    toggleScopeHidden(EScope.GLOBAL);

    expect(isHidden(EScope.GLOBAL)).toBe(true);
  });

  it("should leave what the other scope has hidden as it is", () => {
    toggleScopeHidden(EScope.PLAYER);
    toggleScopeHidden(EScope.GLOBAL);
    toggleScopeHidden(EScope.GLOBAL);

    expect([...useDocumentStore.getState().hidden]).toEqual(["b"]);
  });

  it("should not take a scope with no TextDraws for a hidden one", () => {
    useDocumentStore.getState().change("Delete", document => ({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "b") }));
    toggleScopeHidden(EScope.PLAYER);

    expect(isHidden(EScope.PLAYER)).toBe(false);
  });

  it("should be no step of the history", () => {
    const { history } = useDocumentStore.getState();

    toggleScopeHidden(EScope.GLOBAL);

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
