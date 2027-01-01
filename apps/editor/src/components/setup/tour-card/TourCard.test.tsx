import type { JSX } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import TourCard from "./TourCard.tsx";



/**
 * @description
 * What of the editor the steps point at, with a canvas to go back to
 *
 * @param props - The props
 * @param props.isPanelOpen - Whether the side panel is there
 * @returns The rendered page
 */
function Page(props: { readonly isPanelOpen?: boolean }): JSX.Element {
  return (
    <>
      <div data-slot="canvas" tabIndex={-1} />
      {["tools", ...props.isPanelOpen === false ? [] : ["panel"], "panel-button", "extras", "outcome", "search"].map(target => <div key={target} data-tour={target} />)}
      <TourCard />
    </>
  );
}

/**
 * @description
 * Read the card as it shows
 *
 * @returns Its title, its text, which step it is and its buttons
 */
function read(): ReadonlyArray<string | null | undefined> {
  const card = screen.getByRole("dialog");

  return [
    card.querySelector("h2")?.textContent,
    card.querySelector("p")?.textContent,
    card.querySelector("span")?.textContent,
    Array.from(card.querySelectorAll("button"), button => button.textContent).join(", "),
  ];
}

describe("a card of the tour", () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 20, 100, 30));
    useDialogStore.getState().goTour(0);
  });

  afterEach(() => vi.restoreAllMocks());

  it("should go through the five steps with what goes on, which has the focus all the way, and give it to the canvas at the end", async () => {
    render(<Page />);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    const seen: Array<ReturnType<typeof read>> = [];

    for (let step = 0; step < 5; step++) {
      seen.push(read());
      expect(document.activeElement?.textContent).toBe(step === 4 ? "Done" : "Next");
      fireEvent.click(document.activeElement!);
    }

    expect(seen).toEqual([
      ["Put something on the screen", "Pick a tool and draw with it on the game's screen, or drag it there.", "1 of 5", "Skip, Next"],
      ["Change what is selected", "Its text, its place and its colors are in this panel. The layers are under them.", "2 of 5", "Skip, Back, Next"],
      ["See what goes with it", "HUD shows the map, the chat and the rest a player has on the screen. Code shows the screen as text and as Pawn code, and both change as you work.", "3 of 5", "Skip, Back, Next"],
      ["Try it, then take it along", "Preview shows the screen as a player sees it. Export copies the Pawn code for your server.", "4 of 5", "Skip, Back, Next"],
      ["Find anything", "Type what you want to do or what you are looking for. Ctrl+K opens it from anywhere.", "5 of 5", "Back, Done"],
    ]);
    expect(useDialogStore.getState().tour).toBeNull();
    expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas");
  });

  it("should have a frame around what it points at, which takes no pointer", () => {
    render(<Page />);

    const frame = document.querySelector<HTMLElement>("[data-slot=tour-frame]")!;

    expect([frame.style.left, frame.style.top, frame.style.width, frame.style.height]).toEqual(["10px", "20px", "100px", "30px"]);
    expect(frame.className).toContain("pointer-events-none");
    expect(frame.getAttribute("aria-hidden")).toBe("true");
  });

  it("should go back, and have the focus on what goes on where the button that was pressed is gone", async () => {
    useDialogStore.getState().goTour(1);
    render(<Page />);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    const back = screen.getByRole("button", { name: "Back" });

    act(() => back.focus());
    fireEvent.click(back);

    expect(useDialogStore.getState().tour).toBe(0);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));
  });

  it("should end with Skip and give the canvas the focus", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(useDialogStore.getState().tour).toBeNull();
    expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas");
  });

  it("should end with Escape in it, and stay as Escape is pressed on the canvas or something else is", async () => {
    render(<Page />);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    const canvas = document.querySelector<HTMLElement>("[data-slot=canvas]")!;
    const heard = vi.fn();

    window.addEventListener("keydown", heard);
    act(() => canvas.focus());
    fireEvent.keyDown(canvas, { key: "Escape" });
    fireEvent.pointerDown(canvas);
    fireEvent.click(canvas);

    expect(useDialogStore.getState().tour).toBe(0);
    // The canvas has its own use for the key.
    expect(heard).toHaveBeenCalledOnce();
    window.removeEventListener("keydown", heard);

    act(() => screen.getByRole("button", { name: "Next" }).focus());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });

    expect(useDialogStore.getState().tour).toBeNull();
  });

  it("should hand the focus on to the top of the page at its end, where nothing that shows would have it", async () => {
    render(
      <>
        <button type="button" tabIndex={0}>File</button>
        <Page />
      </>,
    );
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    const ends = document.querySelectorAll<HTMLElement>("[data-base-ui-focus-guard][data-type=outside]");

    expect(ends).toHaveLength(2);
    act(() => ends[1]?.focus());
    expect(document.activeElement?.textContent).toBe("File");
  });

  it("should point at the button that shows the side panel while that is closed, and say so", () => {
    useDialogStore.getState().goTour(1);
    render(<Page isPanelOpen={false} />);

    expect(read()[1]).toBe("Its text, its place and its colors are in the panel this button shows, with the layers under them.");
  });

  it("should say nothing of the shortcut of the command menu once the user took that away, and say another as it was given", () => {
    useDialogStore.getState().goTour(4);
    render(<Page />);
    act(() => useSettingsStore.getState().setShortcuts({ "file.command-menu": [{ mod: true, alt: false, shift: true, key: "p" }] }));

    expect(read()[1]).toBe("Type what you want to do or what you are looking for. Ctrl+Shift+P opens it from anywhere.");

    act(() => useSettingsStore.getState().setShortcuts({ "file.command-menu": [] }));

    expect(read()[1]).toBe("Type what you want to do or what you are looking for.");
  });

  it("should have a link to leave a tip in the last step alone, before its buttons and without the focus, which is noted as it is followed and leaves the card where it is", async () => {
    useDialogStore.getState().goTour(3);
    render(<Page />);

    expect(screen.queryByRole("link")).toBeNull();

    act(() => useDialogStore.getState().goTour(4));
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Done"));

    const card = screen.getByRole("dialog");
    const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Leave a tip" });

    expect(card.textContent).toContain("SATD is free and open source.Leave a tip");
    expect([link.href, link.target]).toEqual(["https://to.ouss.es/tip", "_blank"]);
    expect(Array.from(card.querySelectorAll("a, button"), stop => stop.textContent)).toEqual(["Leave a tip", "Back", "Done"]);

    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(link);

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");
    expect(useDialogStore.getState().tour).toBe(4);
  });

  it("should be gone while something lies over the editor, and have the focus after it only where it had it before", async () => {
    render(<Page />);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    act(() => useDialogStore.getState().openMenu());

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector("[data-slot=tour-frame]")).toBeNull();

    act(() => useDialogStore.getState().closeMenu());
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    // What is run from the command menu takes its place, with nothing over the editor for as long as nobody sees.
    act(() => useDialogStore.getState().openMenu());
    act(() => {
      useDialogStore.getState().closeMenu(false);
      useDialogStore.getState().openPreview();
    });
    act(() => useDialogStore.getState().closePreview());
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));

    act(() => document.querySelector<HTMLElement>("[data-slot=canvas]")!.focus());
    act(() => useDialogStore.getState().openPreview());
    act(() => useDialogStore.getState().closePreview());

    expect(screen.getByRole("dialog", { name: "Put something on the screen" })).toBeDefined();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas");
  });
});
