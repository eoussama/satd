import type { JSX, ReactNode } from "react";

import type { TPopupFocus } from "../core/types/focus.type.ts";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../components/ui/dialog.tsx";
import { Popover, PopoverContent } from "../components/ui/popover.tsx";
import { TooltipProvider } from "../components/ui/tooltip.tsx";



/**
 * @description
 * What stands on a page with a dialog on it
 */
interface IPageProps {

  /**
   * @description
   * Whether the dialog is open
   */
  readonly open: boolean;

  /**
   * @description
   * What the dialog gives the focus to first
   */
  readonly first?: TPopupFocus;

  /**
   * @description
   * What it gives the focus to as it closes
   */
  readonly last?: TPopupFocus;

  /**
   * @description
   * What the dialog holds, a field and a button unless given
   */
  readonly children?: ReactNode;
}

/**
 * @description
 * A page with a canvas and a list beside it, and a dialog over them
 *
 * @param props - The page props
 * @returns The rendered page
 */
function Page(props: IPageProps): JSX.Element {
  const { open, first, last, children } = props;

  return (
    <TooltipProvider>
      <div role="application" tabIndex={0}>Canvas</div>
      <div role="listbox" tabIndex={0}>Layers</div>

      <Dialog open={open}>
        <DialogContent showCloseButton={false} initialFocus={first} finalFocus={last}>
          <DialogTitle>Export</DialogTitle>
          {children ?? (
            <>
              <input aria-label="Name" />
              <button type="button">Do it</button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}

/**
 * @description
 * Tell what has the focus
 *
 * @returns What it says, or what it is called
 */
function focused(): string | null | undefined {
  return document.activeElement === document.body ? "nothing" : document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent;
}

describe("the focus of what opens over the editor", () => {
  // No frame ever comes, as on a computer that is busy.
  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", () => 0);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be on the first thing in it as it opens, and where it was before as it is told to close, with no frame to wait for", async () => {
    const { rerender } = render(<Page open={false} />);

    screen.getByRole("listbox").focus();
    rerender(<Page open />);
    await act(async () => {});
    expect(focused()).toBe("Name");

    rerender(<Page open={false} />);
    await act(async () => {});
    expect(focused()).toBe("Layers");
  });

  it("should be on what it is asked for, on the dialog where nothing in it can have it, and left alone where it is taken care of", async () => {
    const { rerender } = render(<Page open={false} />);

    screen.getByRole("application").focus();
    rerender(<Page open first={() => screen.getByText("Do it")} last={() => screen.getByRole("listbox")} />);
    await act(async () => {});
    expect(focused()).toBe("Do it");
    rerender(<Page open={false} last={() => screen.getByRole("listbox")} />);
    await act(async () => {});
    expect(focused()).toBe("Layers");

    rerender(<Page open><p>Nothing to press</p></Page>);
    await act(async () => {});
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    rerender(<Page open={false} last={false} />);
    await act(async () => {});
    expect(document.activeElement?.getAttribute("role")).toBe("dialog");

    screen.getByRole("listbox").focus();
    rerender(<Page open first={false} />);
    await act(async () => {});
    expect(focused()).toBe("Layers");
  });

  it("should stay with what took it by itself, as it opens and as it closes", async () => {
    const { rerender } = render(<Page open={false} />);

    rerender(
      <Page open>
        <button type="button">First</button>
        <input autoFocus aria-label="Search" />
      </Page>,
    );
    await act(async () => {});
    expect(focused()).toBe("Search");

    rerender(<Page open={false} />);
    screen.getByRole("listbox").focus();
    await act(async () => {});
    expect(focused()).toBe("Layers");
  });

  it("should be on the canvas once it closes where what had it before is gone", async () => {
    const { rerender } = render(<Page open={false} />);
    const menu = document.body.appendChild(document.createElement("button"));

    screen.getByRole("application").dataset.slot = "canvas";
    menu.focus();
    rerender(<Page open />);
    await act(async () => {});
    menu.remove();
    rerender(<Page open={false} />);
    await act(async () => {});
    expect(focused()).toBe("Canvas");
  });

  it("should not be taken from what was opened while it faded, though it is told what gives it back", async () => {
    vi.unstubAllGlobals();

    const last = vi.fn(() => screen.getByRole("application"));
    const { rerender } = render(<Page open={false} />);

    rerender(<Page open last={last} />);
    await act(async () => {});
    // What closes it takes the focus elsewhere by itself.
    rerender(<Page open={false} last={last} />);
    screen.getByRole("listbox").focus();
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(focused()).toBe("Layers");
    expect(last).toHaveBeenCalledOnce();
  });

  it("should be on nothing once it closes where nothing had it before, so that no key goes into what is closed", async () => {
    const { rerender } = render(<Page open={false} />);

    rerender(<Page open />);
    await act(async () => {});
    expect(focused()).toBe("Name");

    rerender(<Page open={false} />);
    await act(async () => {});
    expect(focused()).toBe("nothing");
  });

  it("should be given by what opens beside a field too, and go back to the field with the key that closes it", async () => {
    render(<button type="button">Color</button>);
    screen.getByText("Color").focus();
    render(<Popover defaultOpen><PopoverContent><button type="button">Red</button></PopoverContent></Popover>);
    await act(async () => {});
    expect(focused()).toBe("Red");

    fireEvent.keyDown(screen.getByText("Red"), { key: "Escape" });
    await act(async () => {});
    expect(focused()).toBe("Color");
  });
});
