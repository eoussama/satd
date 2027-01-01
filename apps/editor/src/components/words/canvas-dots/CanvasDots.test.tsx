import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { colorWordsCommand } from "../../../core/commands/color-words.command.ts";
import { TYPING_PART } from "../../../core/consts/part.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { toTextAim } from "../../../core/typing/aim.helper.ts";
import { beginTyping } from "../../../core/typing/session.helper.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useTypingStore } from "../../../state/typing.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { useWordsStore } from "../../../state/words.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CanvasDots from "./CanvasDots.tsx";



let canvas: HTMLElement;
let stays = 0;

/**
 * @description
 * Type a text on the canvas, with a part of it selected
 *
 * @param text - What it says
 * @param start - Where the part starts
 * @param end - Where it ends
 * @param color - The color of the text, white unless given
 * @returns The field behind it, once the row is there
 */
async function begin(text: string, start: number, end: number, color: number = 0xE1E1E1FF): Promise<HTMLTextAreaElement> {
  const field = canvas.appendChild(document.createElement("textarea"));

  render(<TooltipProvider><CanvasDots /></TooltipProvider>);

  const textdraw = createTextDraw({ id: "a", name: "title", text, color, position: { x: 100, y: 150 }, textSize: { x: 1280, y: 1280 } });

  act(() => {
    useDocumentStore.getState().change("Add", document => addTextDraw(document, textdraw), null, ["a"]);
    field.value = text;
    field.focus();
    field.setSelectionRange(start, end);
    beginTyping(toTextAim(textdraw), field, `dots-${++stays}`);
  });

  await screen.findByRole("toolbar");

  return field;
}

/**
 * @description
 * Read what the document says
 *
 * @returns The text
 */
function readText(): string | undefined {
  return useDocumentStore.getState().history.present.state.textdraws[0]?.text;
}

describe("the row of dots on the canvas", () => {
  beforeEach(() => {
    canvas = document.body.appendChild(document.createElement("main"));
    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  afterEach(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    canvas.remove();
  });

  it("should color the words, which stay selected with the keys where they are, as part of the one step of the stay", async () => {
    const field = await begin("one two three", 4, 7);
    const before = useDocumentStore.getState().history.past.length;

    fireEvent.click(screen.getByRole("button", { name: "Yellow" }));
    expect(readText()).toBe("one ~y~two ~w~three");
    expect(useTypingStore.getState().typed).toMatchObject({ start: 7, end: 10 });
    expect(document.activeElement).toBe(field);
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("The words are yellow.");

    fireEvent.click(await screen.findByRole("button", { name: "Yellow, lighter with each click" }));
    expect(readText()).toBe("one ~y~~h~two ~w~three");
    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);
  });

  it("should stand over the words, go along as the canvas is moved, and be out of sight while they are", async () => {
    await begin("one two three", 4, 7);

    const row = screen.getByRole("toolbar").parentElement!;
    const first = row.style.transform;

    expect(first).toMatch(/^translate\(\d+px, \d+px\)$/);
    expect(row.hasAttribute("data-away")).toBe(false);
    expect(row.dataset.side).toBe("top");

    act(() => useViewStore.getState().panBy({ x: 40, y: 30 }));
    expect(row.style.transform).not.toBe(first);

    act(() => useViewStore.getState().panBy({ x: 0, y: 2000 }));
    expect(row.hasAttribute("data-away")).toBe(true);
  });

  it("should leave a wheel that is turned over it to the canvas", async () => {
    await begin("one two three", 4, 7);

    const turned = vi.fn<(deltaY: number) => void>();

    canvas.addEventListener("wheel", ({ deltaY }) => turned(deltaY));
    fireEvent.wheel(screen.getByRole("button", { name: "Red" }), { deltaY: 40 });
    expect(turned).toHaveBeenCalledExactlyOnceWith(40);
  });

  it("should go as something is typed over the words, and as only a caret is left", async () => {
    const field = await begin("one two three", 4, 7);

    act(() => {
      field.setRangeText("2", 4, 7, "end");
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "2" }));
    });
    await waitFor(() => expect(screen.queryByRole("toolbar")).toBeNull());
    expect(useWordsStore.getState().goTo).toBeNull();
  });

  it("should have the keys for as long as somebody goes along it, and give them back to the text", async () => {
    const field = await begin("one two three", 4, 7);

    act(() => useWordsStore.getState().goTo?.());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "The text's own color" }));
    expect(useTypingStore.getState().typed).not.toBeNull();

    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    fireEvent.click(document.activeElement!);
    expect(readText()).toBe("one ~r~two ~w~three");
    expect(document.activeElement).toBe(await screen.findByRole("button", { name: "Red, lighter with each click" }));
    expect(useAnnounceStore.getState().said).toEqual([]);

    // The dot is on already, and is called what it was.
    fireEvent.click(document.activeElement!);
    expect(readText()).toBe("one ~r~~h~two ~w~three");
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("The words are a lighter red.");

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([10, 13]);
    expect(useTypingStore.getState().typed).not.toBeNull();
  });

  it("should say what a second press gave the words before the row shows the first", async () => {
    await begin("one two three", 4, 7);

    act(() => useWordsStore.getState().goTo?.());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    fireEvent.click(document.activeElement!);
    fireEvent.click(document.activeElement!);
    expect(readText()).toBe("one ~r~~h~two ~w~three");
    expect(screen.queryByRole("button", { name: "Red", pressed: false })).not.toBeNull();
    expect(useAnnounceStore.getState().said.map(({ message }) => message)).toEqual(["The words are a lighter red."]);
  });

  it("should say what a dot gave the words again that the row showed as on all the while", async () => {
    await begin("one two three", 4, 7);

    act(() => useWordsStore.getState().goTo?.());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    fireEvent.click(document.activeElement!);

    const red = await screen.findByRole("button", { name: "Red, lighter with each click" });

    fireEvent.click(screen.getByRole("button", { name: "Green" }));
    fireEvent.click(red);
    expect(readText()).toBe("one ~r~two ~w~three");
    expect(red.getAttribute("aria-pressed")).toBe("true");
    expect(useAnnounceStore.getState().said.map(({ message }) => message)).toEqual(["The words are red."]);
  });

  it("should end the typing as the focus goes on from it to something else", async () => {
    await begin("one two three", 4, 7);

    act(() => useWordsStore.getState().goTo?.());
    act(() => canvas.focus());
    expect(useTypingStore.getState().typed).toBeNull();
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(useWordsStore.getState().goTo).toBeNull();
  });

  it("should be a place the command leads to from the command menu as well, which ends the typing as it opens: the text is gone into again, with the same words", async () => {
    await TYPING_PART.load();
    await begin("one two three", 4, 7);

    const menu = document.body.appendChild(document.createElement("div"));
    const input = menu.appendChild(document.createElement("input"));

    menu.dataset.commandMenu = "";
    act(() => useDialogStore.getState().openMenu());
    act(() => input.focus());
    expect(useTypingStore.getState().typed).toBeNull();
    expect(colorWordsCommand.isAvailable()).toBe(true);

    act(() => {
      useDialogStore.getState().closeMenu();
      colorWordsCommand.run();
    });
    expect(useTypingStore.getState().typed).toMatchObject({ id: "a", start: 4, end: 7 });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "The text's own color" }));

    // Closed with nothing chosen, there is no way back.
    act(() => useDialogStore.getState().openMenu());
    act(() => input.focus());
    expect(colorWordsCommand.isAvailable()).toBe(true);
    await act(async () => useDialogStore.getState().closeMenu());
    expect(colorWordsCommand.isAvailable()).toBe(false);
    menu.remove();
  });

  it("should say what the rest turns to, for as long as the words are selected, for no dot to move as one is pressed", async () => {
    const field = await begin("one two three", 4, 7, 0xF2C14EFF);

    const note = screen.getByText("The rest turns yellow: the game has no way back to this text's own color.");

    expect(screen.getByRole("toolbar").getAttribute("aria-describedby")).toBe(note.id);
    expect(screen.getAllByRole("button").every(button => button.tabIndex === -1)).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Red" }));
    await screen.findByRole("button", { name: "Red, lighter with each click" });
    expect(screen.getByText(/^The rest turns yellow/)).toBe(note);

    // The next words that are selected have a color the game has a way back to.
    act(() => {
      field.setSelectionRange(14, 17);
      field.dispatchEvent(new Event("selectionchange"));
    });
    await waitFor(() => expect(screen.queryByText(/^The rest/)).toBeNull());
    expect(screen.getByRole("toolbar")).toBeDefined();

    act(() => {
      field.setSelectionRange(7, 10);
      field.dispatchEvent(new Event("selectionchange"));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Red, lighter with each click" })).toBeDefined());
    expect(screen.queryByText(/^The rest/)).toBeNull();
  });

  it("should leave a text as it is that would be longer than the game takes one", async () => {
    const text = `one ${"a".repeat(793)}`;

    await begin(text, 0, 3);
    fireEvent.click(screen.getByRole("button", { name: "Red" }));
    expect(screen.getByText("That would be 803 characters, and the game takes 799.")).toBeDefined();
    expect(readText()).toBe(text);
  });

  it("should take the focus from nothing where it is pressed beside a dot", async () => {
    await begin("one two three", 4, 7);

    expect(fireEvent.mouseDown(screen.getByRole("toolbar").parentElement!)).toBe(false);
  });
});
