import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EHalf } from "../../../core/enums/half.enum.ts";
import { useHalvesStore } from "../../../state/halves.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import HalfToggle from "./HalfToggle.tsx";



describe("the button that collapses a half of the side panel", () => {
  it("should collapse its half and open it again, and say which of the two it is", () => {
    render(<HalfToggle half={EHalf.LAYERS} />);

    const button = screen.getByRole("button", { name: "Toggle layers panel" });

    expect(button.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.LAYERS);
    expect(button.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("should have a tooltip with its shortcut", async () => {
    render(<HalfToggle half={EHalf.PROPERTIES} />);
    fireEvent.focus(screen.getByRole("button"));

    expect((await screen.findByText("Toggle properties panel")).textContent).toBe("Toggle properties panelCtrl+Shift+2");
    expect(screen.queryByText("This window has room for one of the two")).toBeNull();
  });

  it("should say that there is no room where its half gave way for want of it, and open it in place of the other", async () => {
    act(() => useHalvesStore.getState().measure(240));
    render(
      <>
        <HalfToggle half={EHalf.PROPERTIES} />
        <HalfToggle half={EHalf.LAYERS} />
      </>,
    );

    const [properties, layers] = screen.getAllByRole("button");

    expect(properties?.hasAttribute("aria-description")).toBe(false);
    expect(layers?.getAttribute("aria-description")).toBe("This window has room for one of the two");

    fireEvent.focus(layers!);

    expect(await screen.findByText("This window has room for one of the two")).toBeDefined();

    fireEvent.click(layers!);

    expect([properties, layers].map(button => button?.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
    // Nothing of that is kept: both are there again once the window has the room.
    expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();
  });
});
