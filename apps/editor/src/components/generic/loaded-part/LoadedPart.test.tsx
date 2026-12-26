import type { JSX } from "react";

import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createPart } from "../../../core/app/part.helper.ts";
import { Dialog, DialogContent, DialogTitle } from "../../ui/dialog.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LoadedPart from "./LoadedPart.tsx";



/**
 * @description
 * A part of the editor that says what it is given
 *
 * @param props - What it is given
 * @param props.name - What it says
 * @returns The rendered part
 */
function Part(props: { name: string }): JSX.Element {
  return <button type="button" data-first-focus>{props.name}</button>;
}

describe("a part of the editor in its place", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should say that it is on its way until it is there, and hand it what it is given", async () => {
    render(<LoadedPart part={createPart(async () => ({ default: Part }))} what="The part" props={{ name: "Copy" }} />);

    expect(screen.getByText("Loading")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();

    await act(async () => {});

    expect(screen.queryByText("Loading")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("should be there with the first render once it was loaded", async () => {
    const part = createPart(async () => ({ default: Part }));

    await part.load();
    render(<LoadedPart part={part} what="The part" props={{ name: "Copy" }} />);

    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("should say why it cannot be there, with the way to try again", async () => {
    vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoadedPart part={createPart<{ default: typeof Part }>(async () => Promise.reject(new Error("Offline")))} what="The part" props={{ name: "Copy" }} />);
    await act(async () => {});

    expect(screen.getByRole("alert").textContent).toContain("The part could not be loaded.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("should take the focus as it arrives in a dialog that is open already, and leave it alone anywhere else", async () => {
    let arrive: (part: { default: typeof Part }) => void = () => {};
    const load = async (): Promise<{ default: typeof Part }> => new Promise(resolve => void (arrive = resolve));
    const { unmount } = render(
      <TooltipProvider>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Export</DialogTitle>
            <LoadedPart part={createPart(load)} what="The part" props={{ name: "Copy" }} />
          </DialogContent>
        </Dialog>
      </TooltipProvider>,
    );

    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" })));
    await act(async () => arrive({ default: Part }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));

    unmount();
    render(<LoadedPart part={createPart(load)} what="The part" props={{ name: "Copy" }} />);
    await act(async () => arrive({ default: Part }));

    expect(document.activeElement).toBe(document.body);
  });
});
