import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { TOUR_PART } from "../../../core/consts/part.const.ts";
import { TOUR_STEPS } from "../../../core/consts/tour.const.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import App from "../../layout/app/App.tsx";



describe("the tour", () => {
  // It is loaded before it begins.
  beforeAll(async () => void await TOUR_PART.load());

  afterEach(() => document.documentElement.removeAttribute("data-look"));

  it("should point at nothing that is not in the editor", () => {
    render(<App />);

    const targets = TOUR_STEPS.flatMap(step => [step.target, ...step.otherwise === undefined ? [] : [step.otherwise.target]]);
    const counts = Object.fromEntries(targets.map(target => [target, document.querySelectorAll(`[data-tour="${target}"]`).length]));

    expect(counts, "a part of the editor lost its data-tour, which core/consts/tour.const.ts finds it by").toEqual({ "tools": 5, "panel": 1, "panel-button": 1, "extras": 2, "outcome": 2, "search": 1 });
    // And nothing says that it is pointed at which is not.
    expect(new Set(Array.from(document.querySelectorAll<HTMLElement>("[data-tour]"), element => element.dataset.tour))).toEqual(new Set(targets));
  });

  it("should be there only while somebody is shown around", () => {
    const measure = Element.prototype.getBoundingClientRect;

    Element.prototype.getBoundingClientRect = () => new DOMRect(10, 10, 100, 20);
    render(<App />);

    expect(screen.queryByText("Put something on the screen")).toBeNull();

    act(() => useDialogStore.getState().goTour(0));

    expect(screen.getByRole("dialog", { name: "Put something on the screen" })).toBeDefined();

    act(() => useDialogStore.getState().goTour(null));

    expect(screen.queryByText("Put something on the screen")).toBeNull();
    Element.prototype.getBoundingClientRect = measure;
  });
});
