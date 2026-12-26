import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ESpriteIssue } from "../../../core/enums/sprite-issue.enum.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import SolidNote from "./SolidNote.tsx";



describe("the note of a sprite that is drawn solid", () => {
  it("should be what the issues say of the one selected sprite, and gone with it", () => {
    const [first, second] = [addSprite("a", 0, 0), addSprite("b", 0, 0)];
    const { container, rerender } = render(<SolidNote textdraws={[first]} />);

    expect(container.textContent).toBe("");

    act(() => useIssuesStore.getState().report([{ code: ESpriteIssue.SOLID, severity: null, textdrawId: "a", message: "The game draws it solid." }]));

    expect(container.textContent).toBe("The game draws it solid.");

    rerender(<SolidNote textdraws={[second]} />);

    expect(container.textContent).toBe("");

    rerender(<SolidNote textdraws={[first, second]} />);

    expect(container.textContent).toBe("");

    rerender(<SolidNote textdraws={[first]} />);
    act(() => useIssuesStore.getState().report([]));

    expect(container.textContent).toBe("");
  });
});
