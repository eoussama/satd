import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandKeys from "./CommandKeys.tsx";



describe("the shortcut of a command", () => {
  it("should be the one the user has for it", () => {
    const { container } = render(<CommandKeys command={ECommand.TOGGLE_LOCKED} />);

    expect(container.querySelector("kbd")?.textContent).toMatch(/L$/);

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.TOGGLE_LOCKED]: [{ mod: true, alt: true, shift: false, key: "k" }] }));

    expect(container.querySelector("kbd")?.textContent).toMatch(/K$/);
  });

  it("should be nothing for a command with none", () => {
    const { container } = render(<CommandKeys command={ECommand.TOGGLE_HIDDEN_GLOBAL} />);

    expect(container.querySelector("kbd")).toBeNull();
  });
});
