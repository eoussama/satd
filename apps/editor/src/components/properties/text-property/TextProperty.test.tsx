import type { JSX } from "react";

import type { IGameService } from "../../../core/types/game.type.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw, EFont } from "@satd/model";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { useWordsStore } from "../../../state/words.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TEST_SERVICE } from "../../../test/service.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import TextProperty from "./TextProperty.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));



/**
 * @description
 * The field of the text of what is selected, as the properties panel renders it
 *
 * @returns The rendered field
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <TextProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} />;
}

/**
 * @description
 * Render the field of the text for a selection
 *
 * @param ids - The ids of the TextDraws to select
 * @returns The field
 */
function field(ids: ReadonlyArray<string>): HTMLTextAreaElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);

  return screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" });
}

/**
 * @description
 * Read the text of each TextDraw of the store's document
 *
 * @returns The texts, in the order of the document
 */
function texts(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.text);
}

/**
 * @description
 * Count the steps the history can undo
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("the text property", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", text: "~r~Wasted" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "b", text: "Busted" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "s", name: "s", text: "hud:radardisc", font: EFont.SPRITE })));
  });

  it("should take the caret when it is asked to, with the whole text selected for what is typed to take its place, also before it shows", () => {
    const input = field(["a"]);

    act(() => usePropertiesStore.getState().ask(EAsk.TEXT));

    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 9]);
    expect(usePropertiesStore.getState().asked).toBeNull();

    cleanup();
    usePropertiesStore.getState().ask(EAsk.TEXT);

    const next = field(["b"]);

    expect(document.activeElement).toBe(next);
  });

  it("should come into view as it takes the caret, wherever the panel is scrolled to", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    const input = field(["a"]);

    act(() => usePropertiesStore.getState().ask(EAsk.TEXT));

    expect(scroll.mock.contexts).toEqual([input]);
    scroll.mockRestore();
  });

  it("should say that nothing shows of what is typed into a box whose letters have no width, until they have one", () => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "box", name: "box", text: "_", useBox: true, letterSize: { x: 0, y: 5 } })));

    const input = field(["box"]);

    expect(input.getAttribute("aria-describedby")).toBeNull();

    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});

    input.focus();
    fireEvent.change(input, { target: { value: "Login" } });

    const note = screen.getByText("None of it shows: its letters are 0 wide. Give Letters an X, such as 0.3.");

    expect(input.getAttribute("aria-describedby")).toBe(note.id);
    expect(scroll.mock.contexts).toEqual([note]);
    scroll.mockRestore();

    act(() => useDocumentStore.getState().change("Change letter size", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, letterSize: { x: 0.3, y: 1.5 } })) })));

    expect(note.isConnected).toBe(false);
  });

  it("should take the caret for the name of a sprite where there are no textures to pick from", () => {
    const input = field(["s"]);

    act(() => usePropertiesStore.getState().ask(EAsk.SPRITE));

    expect(document.activeElement).toBe(input);
    expect(usePropertiesStore.getState().asked).toBeNull();
  });

  it("should leave to others what is not about the text", () => {
    field(["a"]);
    act(() => usePropertiesStore.getState().ask(EAsk.BOX_COLOR));

    expect(document.activeElement).toBe(document.body);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.BOX_COLOR);
  });

  it("should be left on Escape, with the text as it was typed", () => {
    const input = field(["a"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Mission passed" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(document.activeElement).not.toBe(input);
    expect(texts()[0]).toBe("Mission passed");
  });

  it("should show the text as a script passes it, tokens included, in a field of several lines", () => {
    const input = field(["a"]);

    expect(input.value).toBe("~r~Wasted");
    expect(input.tagName).toBe("TEXTAREA");
    expect(input.getAttribute("rows")).toBe("3");
  });

  it("should apply what is typed at once, to every selected TextDraw", () => {
    const input = field(["a", "b"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "~g~Passed" } });

    expect(texts()).toEqual(["~g~Passed", "~g~Passed", "hud:radardisc"]);
    expect(input.value).toBe("~g~Passed");
  });

  it("should make one step of everything typed in one stay in the field, and another of the next stay", () => {
    const input = field(["a"]);
    const before = steps();

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "W" } });
    fireEvent.change(input, { target: { value: "Wa" } });
    fireEvent.change(input, { target: { value: "Was" } });

    expect(steps()).toBe(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Edit text");

    act(() => input.blur());
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Wast" } });

    expect(steps()).toBe(before + 2);

    act(() => useDocumentStore.getState().undo());

    expect(texts()[0]).toBe("Was");

    act(() => useDocumentStore.getState().undo());

    expect(texts()[0]).toBe("~r~Wasted");
  });

  it("should type the token of a line break on Enter, where the caret is", () => {
    const input = field(["b"]);

    act(() => input.focus());
    input.setSelectionRange(3, 3);

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(texts()[1]).toBe("Bus~n~ted");
    expect(input.value).toBe("Bus~n~ted");
  });

  it("should type nothing on Enter in the name of a texture, which has no lines", () => {
    useDocumentStore.getState().change("Add sprite", document => addTextDraw(document, createTextDraw({ id: "chip", name: "chip", font: EFont.SPRITE, text: "ld_beat:chit" })));

    const input = field(["chip"]);

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(input.value).toBe("ld_beat:chit");
    expect(texts()).toContain("ld_beat:chit");
  });

  it("should put the token in place of what is selected", () => {
    const input = field(["b"]);

    act(() => input.focus());
    input.setSelectionRange(1, 5);
    fireEvent.keyDown(input, { key: "Enter" });

    expect(texts()[1]).toBe("B~n~d");
  });

  it("should turn a line break that is pasted into the token", () => {
    const input = field(["b"]);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Line one\nLine two\r\nLine three" } });

    expect(texts()[1]).toBe("Line one~n~Line two~n~Line three");
  });

  it("should type no line break in the name of a texture, which Enter selects whole, and leave out one that is pasted with it", () => {
    const input = field(["s"]);

    act(() => input.focus());
    input.setSelectionRange(3, 3);

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(texts()[2]).toBe("hud:radardisc");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 13]);

    fireEvent.change(input, { target: { value: "LD_SPAC:white\r\n" } });

    expect(texts()[2]).toBe("LD_SPAC:white");
  });

  it("should leave Enter to an input method that is composing what is typed", () => {
    const input = field(["b"]);

    act(() => input.focus());
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(texts()[1]).toBe("Busted");
  });

  it("should count the bytes of the text against what the game takes", () => {
    field(["a"]);

    expect(screen.getByText("9 / 799")).toBeDefined();
    expect(screen.getByText("9 of 799 bytes").className).toBe("sr-only");
  });

  it("should count the text of a sprite against the 63 a texture's name can be", () => {
    field(["s"]);

    expect(screen.getByText("13 / 63")).toBeDefined();
  });

  it("should show the count as an error once the text is longer than the game takes", () => {
    const input = field(["a"]);

    expect(screen.getByText("9 / 799").parentElement?.classList.contains("text-destructive")).toBe(false);

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "x".repeat(800) } });

    expect(screen.getByText("800 / 799").parentElement?.classList.contains("text-destructive")).toBe(true);
  });

  it("should be empty and say Mixed for texts that differ, and give one text to all when it is typed in", () => {
    const input = field(["a", "b"]);

    expect(input.value).toBe("");
    expect(input.placeholder).toBe("Mixed");
    expect(screen.getByText("The texts differ").parentElement?.textContent).toBe("MixedThe texts differ");

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Same" } });

    expect(texts().slice(0, 2)).toEqual(["Same", "Same"]);
    expect(screen.getByText("4 / 799")).toBeDefined();
  });

  it("should say what Enter does, and of a sprite how a texture is named", () => {
    field(["a"]);

    expect(screen.getByText("Enter types ~n~, a new line")).toBeDefined();

    cleanup();
    field(["s"]);

    expect(screen.getByText("As LD_SPAC:white")).toBeDefined();
  });

  describe("the dots that color the selected words", () => {
    beforeEach(() => {
      // What a page types is put in by the browser itself, which React does not take for something it did.
      Object.assign(document, {
        execCommand: (_: string, __: boolean, data: string): boolean => {
          const input = document.activeElement as HTMLTextAreaElement;
          const start = input.selectionStart;
          const value = `${input.value.slice(0, start)}${data}${input.value.slice(input.selectionEnd)}`;

          Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(input, value);
          input.setSelectionRange(start + data.length, start + data.length);

          return fireEvent(input, new InputEvent("input", { bubbles: true, inputType: "insertText", data }));
        },
      });
    });

    afterEach(() => void Reflect.deleteProperty(document, "execCommand"));

    /**
     * @description
     * Select a part of the text in the field, as somebody would
     *
     * @param input - The field
     * @param start - Where the part starts
     * @param end - Where it ends
     */
    function mark(input: HTMLTextAreaElement, start: number, end: number): void {
      act(() => {
        input.focus();
        input.setSelectionRange(start, end);
        input.dispatchEvent(new Event("selectionchange", { bubbles: true }));
      });
    }

    /**
     * @description
     * Render the field with what the tooltips of the dots need
     *
     * @param ids - The ids of the TextDraws to select
     * @returns The field
     */
    function show(ids: ReadonlyArray<string>): HTMLTextAreaElement {
      act(() => useDocumentStore.getState().select(ids));
      render(<TooltipProvider><Selected /></TooltipProvider>);

      return screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" });
    }

    it("should stand in place of what Enter does while some of the text is selected, and go with that and with the focus", async () => {
      const input = show(["b"]);

      expect(screen.queryByRole("toolbar")).toBeNull();

      mark(input, 1, 4);
      expect(screen.getByRole("toolbar", { name: "Color of the selected words" })).toBeDefined();
      expect(screen.queryByText("Enter types ~n~, a new line")).toBeNull();
      expect(screen.getByText("6 / 799")).toBeDefined();

      mark(input, 2, 2);
      expect(screen.queryByRole("toolbar")).toBeNull();
      expect(screen.getByText("Enter types ~n~, a new line")).toBeDefined();

      mark(input, 1, 4);
      act(() => input.blur());
      await waitFor(() => expect(screen.queryByRole("toolbar")).toBeNull());
    });

    it("should wait for the pointer that selects to be let go of", async () => {
      const input = show(["b"]);

      fireEvent.pointerDown(input);
      mark(input, 1, 4);
      expect(screen.queryByRole("toolbar")).toBeNull();

      fireEvent.pointerUp(window);
      await waitFor(() => expect(screen.queryByRole("toolbar")).not.toBeNull());
    });

    it("should color the words, which stay selected, as part of the step of the stay in the field, and say so", () => {
      const input = show(["b"]);

      mark(input, 0, 3);
      fireEvent.change(input, { target: { value: "Busted now" } });
      mark(input, 7, 10);

      const before = steps();

      fireEvent.click(screen.getByRole("button", { name: "Yellow" }));
      expect(texts()[1]).toBe("Busted ~y~now");
      expect([input.selectionStart, input.selectionEnd]).toEqual([10, 13]);
      expect(document.activeElement).toBe(input);
      expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("The words are yellow.");

      fireEvent.click(screen.getByRole("button", { name: "Yellow, lighter with each click" }));
      expect(texts()[1]).toBe("Busted ~y~~h~now");
      expect(steps()).toBe(before);
    });

    it("should go on with the keys from the field to the dots and back, as one stay", () => {
      const input = show(["b"]);

      mark(input, 0, 6);
      fireEvent.click(screen.getByRole("button", { name: "Red" }));

      const before = steps();
      const red = screen.getByRole("button", { name: "Red, lighter with each click" });

      act(() => red.focus());
      fireEvent.click(red);
      expect(texts()[1]).toBe("~r~~h~Busted");
      expect(document.activeElement).toBe(red);
      expect(steps()).toBe(before);
      // It was on already, and has nothing else to say of itself.
      expect(useAnnounceStore.getState().said.map(({ message }) => message)).toEqual(["The words are red.", "The words are a lighter red."]);

      // One that comes on with the press says so by itself.
      fireEvent.keyDown(red, { key: "ArrowRight" });
      fireEvent.click(document.activeElement!);
      expect(texts()[1]).toBe("~g~Busted");
      expect(useAnnounceStore.getState().said).toHaveLength(2);

      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      expect(document.activeElement).toBe(input);
      expect([input.selectionStart, input.selectionEnd]).toEqual([3, 9]);
    });

    it("should be a place the command that colors the words leads to, for as long as they are there", () => {
      const input = show(["b"]);

      expect(useWordsStore.getState().goTo).toBeNull();
      mark(input, 0, 6);
      act(() => useWordsStore.getState().goTo?.());
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "The text's own color" }));

      cleanup();
      expect(useWordsStore.getState().goTo).toBeNull();
    });

    it("should say under them what the rest turns to, and why a dot did nothing", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "gold", name: "gold", text: "one two three", color: 0xF2C14EFF })));
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "long", name: "long", text: `one ${"a".repeat(793)}` })));

      const input = show(["gold"]);

      mark(input, 4, 7);

      const note = screen.getByText("The rest turns yellow: the game has no way back to this text's own color.");

      expect(screen.getByRole("toolbar").getAttribute("aria-describedby")).toBe(note.id);
      fireEvent.click(screen.getByRole("button", { name: "Red" }));
      expect(screen.queryByText(/^The rest/)).toBeNull();

      cleanup();

      const other = show(["long"]);

      mark(other, 0, 3);
      fireEvent.click(screen.getByRole("button", { name: "Red" }));
      expect(screen.getByText("That would be 803 characters, and the game takes 799.")).toBeDefined();
      expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("That would be 803 characters, and the game takes 799.");
      expect(other.value).toHaveLength(797);
    });

    it("should be there for several only where they say the same in the same color, and for no sprite", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "twin", name: "twin", text: "Busted" })));
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "gold", name: "gold", text: "Busted", color: 0xF2C14EFF })));

      const input = show(["b", "twin"]);

      mark(input, 0, 6);
      fireEvent.click(screen.getByRole("button", { name: "Green" }));
      expect(texts()).toEqual(["~r~Wasted", "~g~Busted", "hud:radardisc", "~g~Busted", "Busted"]);

      cleanup();
      act(() => useDocumentStore.getState().undo());
      mark(show(["b", "gold"]), 0, 6);
      expect(screen.queryByRole("toolbar")).toBeNull();

      cleanup();
      mark(show(["s"]), 0, 3);
      expect(screen.queryByRole("toolbar")).toBeNull();
    });
  });

  describe("the sprites of a game whose files are known", () => {
    beforeEach(() => {
      TEST_SERVICE.current = {
        library: async () => ({ textures: [{ name: "radardisc", width: 64, height: 64, hasAlpha: true }, { name: "radar_centre", width: 16, height: 16, hasAlpha: true }], problems: [] }),
        thumbnail: async () => null,
      } as unknown as IGameService;

      useGameStore.getState().take({ ...TEST_REPORT, libraries: [{ name: "hud", path: "models/hud.txd", size: 100 }] });
    });

    it("should offer a sprite the textures of the game to pick from, in place of the hint", () => {
      render(<TooltipProvider><Selected /></TooltipProvider>);
      act(() => useDocumentStore.getState().select(["s"]));

      expect(screen.getByRole("button", { name: "Pick a sprite" })).toBeDefined();
      expect(screen.queryByText("Enter types ~n~, a new line")).toBeNull();
    });

    it("should offer nothing to pick from to a text, or to a selection that is not all sprites", () => {
      render(<TooltipProvider><Selected /></TooltipProvider>);
      act(() => useDocumentStore.getState().select(["a"]));

      expect(screen.queryByRole("button", { name: "Pick a sprite" })).toBeNull();

      act(() => useDocumentStore.getState().select(["a", "s"]));

      expect(screen.queryByRole("button", { name: "Pick a sprite" })).toBeNull();
      expect(screen.getByText("Enter types ~n~, a new line")).toBeDefined();
    });

    it("should give the sprite the texture that is picked, as one step", async () => {
      render(<TooltipProvider><Selected /></TooltipProvider>);
      act(() => useDocumentStore.getState().select(["s"]));

      const before = steps();

      fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));
      fireEvent.click(await screen.findByRole("button", { name: "hud:radar_centre 16 × 16" }));

      expect(texts()[2]).toBe("hud:radar_centre");
      expect(steps()).toBe(before + 1);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Edit text");
    });

    it("should still take a name that is typed", () => {
      render(<TooltipProvider><Selected /></TooltipProvider>);
      act(() => useDocumentStore.getState().select(["s"]));

      const input = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" });

      act(() => input.focus());
      fireEvent.change(input, { target: { value: "ld_beat:chit" } });

      expect(texts()[2]).toBe("ld_beat:chit");
    });
  });

  it("should say how a sprite names its texture while nothing is known of the game to pick from", () => {
    field(["s"]);

    expect(screen.queryByRole("button", { name: "Pick a sprite" })).toBeNull();
    expect(screen.queryByText("Enter types ~n~, a new line")).toBeNull();
    expect(screen.getByText("As LD_SPAC:white")).toBeDefined();
  });
});
