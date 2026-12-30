import { undoLabel } from "@satd/history";
import { EScope } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import ScopeProperty from "./ScopeProperty.tsx";



/**
 * @description
 * Tell which of the two scopes are pressed
 *
 * @returns Whether the global one is, and whether the one of each player is
 */
function pressed(): Array<boolean> {
  return ["Global", "Per-player"].map(name => screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true");
}

describe("the scope of what is selected", () => {
  it("should have the two side by side, with the one that is shared pressed and neither when they differ", () => {
    renderSelected(ScopeProperty, { id: "a" }, { id: "b", scope: EScope.PLAYER });

    expect(screen.getByRole("group", { name: "Scope" })).toBeDefined();
    expect(pressed()).toEqual([false, false]);

    fireEvent.click(screen.getByRole("button", { name: "Per-player" }));

    expect(pressed()).toEqual([false, true]);
    expect(readTextDraws().map(textdraw => textdraw.scope)).toEqual([EScope.PLAYER, EScope.PLAYER]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Make per-player");
  });

  it("should change nothing when the one that is pressed is clicked", () => {
    renderSelected(ScopeProperty, { id: "a" });

    const { history } = useDocumentStore.getState();

    fireEvent.click(screen.getByRole("button", { name: "Global" }));

    expect(pressed()).toEqual([true, false]);
    expect(useDocumentStore.getState().history).toBe(history);
  });
});
