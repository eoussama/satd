import type { JSX } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createPart } from "../../../core/app/part.helper.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { Dialog, DialogContent, DialogTitle } from "../../ui/dialog.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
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

  it("should have what it is told to stand in its place until it is there", async () => {
    render(<LoadedPart part={createPart(async () => ({ default: Part }))} what="The part" props={{ name: "Copy" }} standIn={<input aria-label="Draft" />} />);

    expect(screen.getByRole("textbox", { name: "Draft" })).toBeTruthy();
    expect(screen.queryByText("Loading")).toBeNull();

    await act(async () => {});

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("should say so under what stands in where that leaves room, and leave the focus to it", async () => {
    render(<LoadedPart part={createPart(async () => ({ default: Part }))} what="The part" props={{ name: "Copy" }} standIn={<input aria-label="Draft" />} leavesRoom />);

    expect(screen.getByText("Loading").tabIndex).toBe(-1);
    expect(screen.getByRole("textbox", { name: "Draft" })).toBeTruthy();

    await act(async () => {});

    expect(screen.queryByText("Loading")).toBeNull();
  });

  it("should be there with the first render once it was loaded", async () => {
    const part = createPart(async () => ({ default: Part }));

    await part.load();
    render(<LoadedPart part={part} what="The part" props={{ name: "Copy" }} />);

    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("should say why it cannot be there, with the way to try again", async () => {
    vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoadedPart part={createPart<{ default: typeof Part }>(async () => Promise.reject(new Error("Offline")))} what="The part" props={{ name: "Copy" }} standIn={isFailed => <p>{isFailed ? "Not there" : "On its way"}</p>} />);
    expect(screen.getByText("On its way")).toBeTruthy();
    await act(async () => {});

    expect(screen.getByText("Not there")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("The part could not be loaded.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  describe("in a dialog that opened without it", () => {
    const onHeard = vi.fn<(key: string) => void>();

    let arrive: (part: { default: typeof Part }) => void;
    let give: (error: Error) => void;

    const load = async (): Promise<{ default: typeof Part }> => new Promise((resolve, reject) => {
      arrive = resolve;
      give = reject;
    });

    /**
     * @description
     * Open a dialog that holds the part, which is on its way
     *
     * @param standIn - What stands in its place
     * @returns A promise that settles once the dialog is open
     */
    async function open(standIn?: JSX.Element): Promise<void> {
      const part = createPart(load);

      onHeard.mockClear();

      render(
        <TooltipProvider>
          <Dialog defaultOpen>
            <DialogContent initialFocus={findFirstFocus}>
              <DialogTitle>Export</DialogTitle>
              <div onKeyDown={({ key }) => onHeard(key)}>
                <LoadedPart part={part} what="The part" props={{ name: "Copy" }} standIn={standIn} />
              </div>
            </DialogContent>
          </Dialog>
        </TooltipProvider>,
      );

      await vi.waitFor(() => expect(document.activeElement).toBe(standIn === undefined ? screen.getByText("Loading") : screen.getByRole("textbox")));
    }

    it("should have one press of Escape close the dialog, and nothing in it take that press", async () => {
      await open();
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });

      await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("should take no focus as it arrives in a dialog that was closed meanwhile and is still on the page", async () => {
      await open();
      // What closed goes with a frame, and none comes.
      vi.stubGlobal("requestAnimationFrame", () => 0);
      await act(async () => fireEvent.keyDown(document.activeElement!, { key: "Escape" }));
      await act(async () => arrive({ default: Part }));

      expect(document.querySelector("[data-closed] [data-first-focus]")?.textContent).toBe("Copy");
      expect(document.activeElement).toBe(document.body);
      vi.unstubAllGlobals();
    });

    it("should hand the focus to what is first in the dialog as it arrives", async () => {
      await open();
      await act(async () => arrive({ default: Part }));

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
    });

    it("should hand the focus to the way to try again when it cannot be loaded, and on once it is", async () => {
      vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
      await open();
      await act(async () => give(new Error("Offline")));

      const retry = screen.getByRole("button", { name: "Try again" });

      expect(document.activeElement).toBe(retry);

      await act(async () => fireEvent.click(retry));
      await act(async () => arrive({ default: Part }));

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
    });

    it("should have the keys that came before it pressed on what is first in it, and none that gave up on it", async () => {
      const onClick = vi.fn();

      await open();
      fireEvent.keyDown(document.activeElement!, { key: "x" });
      fireEvent.keyDown(document.activeElement!, { key: "Enter" });
      expect(onHeard).not.toHaveBeenCalled();
      document.addEventListener("click", onClick, { once: true });
      await act(async () => arrive({ default: Part }));

      expect(onHeard.mock.calls).toEqual([["x"], ["Enter"]]);
      expect(onClick.mock.lastCall?.[0].target).toBe(screen.getByRole("button", { name: "Copy" }));
    });

    it("should have them from the Tab key on where a field takes what is typed", async () => {
      await open(<input data-first-focus aria-label="Draft" />);
      fireEvent.keyDown(document.activeElement!, { key: "x" });
      expect(onHeard.mock.calls).toEqual([["x"]]);
      expect(fireEvent.keyDown(document.activeElement!, { key: "Tab" })).toBe(false);
      expect(fireEvent.keyDown(document.activeElement!, { key: "y" })).toBe(false);
      expect(onHeard).toHaveBeenCalledOnce();
      await act(async () => arrive({ default: Part }));

      // It goes on from what is first in the part, and the next one is for what it comes to.
      expect(onHeard.mock.calls).toEqual([["x"], ["Tab"]]);
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    });

    it("should leave them to the browser once it cannot be loaded, for the way to try again", async () => {
      vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
      await open();
      fireEvent.keyDown(document.activeElement!, { key: "x" });
      await act(async () => give(new Error("Offline")));
      expect(fireEvent.keyDown(document.activeElement!, { key: "Tab" })).toBe(true);
      await act(async () => fireEvent.click(screen.getByRole("button", { name: "Try again" })));
      await act(async () => arrive({ default: Part }));

      expect(onHeard.mock.calls).toEqual([["Tab"]]);
    });

    it("should leave the focus where the user took it meanwhile", async () => {
      await open();
      act(() => screen.getByRole("button", { name: "Close" }).focus());
      await act(async () => arrive({ default: Part }));

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    });
  });

  it("should hand the focus on as it arrives in what opens beside a field too", async () => {
    let arrive: (loaded: { default: typeof Part }) => void = () => {};
    const part = createPart(async () => new Promise<{ default: typeof Part }>(resolve => void (arrive = resolve)));

    render(
      <Popover defaultOpen>
        <PopoverTrigger>Pick</PopoverTrigger>
        <PopoverContent>
          <LoadedPart part={part} what="The part" props={{ name: "Copy" }} />
        </PopoverContent>
      </Popover>,
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByText("Loading")));
    await act(async () => arrive({ default: Part }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
  });

  it("should hand the focus on as it arrives in what opened beside a field without it, which closes with one press of Escape too", async () => {
    let arrive: (part: { default: typeof Part }) => void = () => {};

    render(
      <Popover>
        <PopoverTrigger>Pick</PopoverTrigger>
        <PopoverContent initialFocus={findFirstFocus}>
          <LoadedPart part={createPart(async () => new Promise<{ default: typeof Part }>(resolve => void (arrive = resolve)))} what="The part" props={{ name: "Copy" }} />
        </PopoverContent>
      </Popover>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Pick" }));
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByText("Loading")));
    await act(async () => arrive({ default: Part }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should leave the focus alone anywhere else", async () => {
    render(<LoadedPart part={createPart(async () => ({ default: Part }))} what="The part" props={{ name: "Copy" }} />);
    await act(async () => {});

    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(document.activeElement).toBe(document.body);
  });
});
