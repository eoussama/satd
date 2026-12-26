import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAnnounceStore } from "../../../state/announce.state.ts";
import Announcer from "./Announcer.tsx";



describe("the announcer", () => {
  it("should be there before anything is said, and wait for whoever is read to", () => {
    const { container } = render(<Announcer />);

    expect(container.querySelector("[aria-live=polite]")?.textContent).toBe("");
    expect(container.querySelector("[role]")).toBeNull();
  });

  it("should hold what was said, in a paragraph that is added each time", () => {
    const { container } = render(<Announcer />);

    act(() => useAnnounceStore.getState().say("Zoom 50%"));

    const first = container.querySelector("p");

    expect(first?.textContent).toBe("Zoom 50%");

    act(() => useAnnounceStore.getState().say("Zoom 50%"));

    expect(Array.from(container.querySelectorAll("p"), said => said.textContent)).toEqual(["Zoom 50%", "Zoom 50%"]);
    expect(container.querySelector("p")).toBe(first);
  });
});
