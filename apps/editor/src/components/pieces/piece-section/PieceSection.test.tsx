import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { selectUnits, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { nest } from "../../../test/groups.ts";
import { follow, keepPalettes, SHOP } from "../../../test/palettes.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../../test/pieces.ts";
import { editPrefabAlone, makeCard } from "../../../test/settings.ts";
import SelectionProperties from "../../properties/selection-properties/SelectionProperties.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";



/**
 * @description
 * The properties of what is selected by now
 *
 * @returns The rendered properties
 */
function Selected(): JSX.Element {
  return <TooltipProvider><SelectionProperties textdraws={useSelectedTextDraws()} /></TooltipProvider>;
}

/**
 * @description
 * List the sections that show
 *
 * @returns Their headings
 */
function sections(): ReadonlyArray<string | null> {
  return screen.getAllByRole("heading").map(({ textContent }) => textContent);
}

/**
 * @description
 * List the rows of the first section, which is that of what is ready-made
 *
 * @returns What each is called
 */
function rows(): ReadonlyArray<string | null | undefined> {
  return [...document.querySelectorAll("section")[0]!.querySelectorAll("[data-slot=property-row]")].map(row => row.firstElementChild?.textContent);
}

/**
 * @description
 * Read the step an undo takes back
 *
 * @returns What it is called
 */
function step(): string | null {
  return undoLabel(useDocumentStore.getState().history);
}

describe("the properties of what is ready-made", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });
  });

  it("should be what is set on it as a whole, and not what each of its parts has", () => {
    editPiece(EPieceKind.BUTTON);
    render(<Selected />);

    expect(sections()).toEqual(["Rounded button", "Arrange", "Place", "In the game"]);
    expect(screen.getByText("7 TextDraws")).toBeDefined();
    expect(rows()).toEqual(["Text", "Text color", "Color", "Corner"]);
    expect(within(screen.getByRole("region", { name: "Place" })).getAllByRole("spinbutton")).toHaveLength(4);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByRole("button", { name: "Ungroup" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Make a prefab" })).toBeDefined();
    expect(screen.queryByText(/Made for/)).toBeNull();
  });

  it("should have a button in a prefab beside each that lets every copy have its own, but for what is one of a few", () => {
    const buttons = (): ReadonlyArray<string | null> => [...document.querySelectorAll("[data-slot=setting-button]")].map(button => button.getAttribute("aria-label"));

    editPrefabAlone(makeCard());
    render(<Selected />);
    act(() => useDocumentStore.getState().select([], ["bar"]));
    expect(rows()).toEqual(["Full", "Color", "Background", "Border", "Direction"]);
    expect(buttons()).toEqual(["Each copy can have its own number: Stock", "Each copy can have its own color: Accent", "Let each copy have its own color: Background", "Let each copy have its own number: Border"]);

    act(() => useProjectStore.setState({ prefab: null }));
    expect(buttons()).toEqual([]);
  });

  it("should set a number, a color, a text and a direction, each as one step", () => {
    editPiece(EPieceKind.BUTTON);

    const { unmount } = render(<Selected />);
    const corner = screen.getByRole("spinbutton", { name: "Corner" });

    fireEvent.change(corner, { target: { value: "0" } });
    fireEvent.keyDown(corner, { key: "Enter" });
    expect([step(), readSaid().values.corner]).toEqual(["Change corner", 0]);
    expect(screen.getByText("2 TextDraws")).toBeDefined();

    const color = screen.getByRole("textbox", { name: "Color" });

    fireEvent.change(color, { target: { value: "#FF0000" } });
    fireEvent.keyDown(color, { key: "Enter" });
    expect([step(), readTextDraw("button_fill").color, readTextDraw("button_label").color]).toEqual(["Change color", 0xFF0000FF, 0xFFFFFFFF]);

    const text = screen.getByRole("textbox", { name: "Text" });

    fireEvent.focus(text);
    fireEvent.change(text, { target: { value: "Bu" } });
    fireEvent.change(text, { target: { value: "Buy" } });
    expect([step(), readTextDraw("button_label").text]).toEqual(["Edit text", "Buy"]);
    act(() => useDocumentStore.getState().undo());
    expect([step(), readTextDraw("button_label").text]).toEqual(["Change color", "Button"]);
    unmount();

    editPiece(EPieceKind.GRADIENT);
    render(<Selected />);
    fireEvent.click(screen.getByRole("button", { name: "Across" }));
    expect([step(), readSaid().values.direction]).toEqual(["Change direction", "across"]);
    fireEvent.click(screen.getByRole("button", { name: "Across" }));
    expect(readSaid().values.direction).toBe("across");
  });

  it("should show a color that follows one of a palette by its name, take one by it, and be the number for several that do not all follow it", () => {
    keepPalettes(SHOP);
    editPiece(EPieceKind.BUTTON);
    render(<Selected />);

    const type = (value: string): void => {
      const color = screen.getByRole("textbox", { name: "Color" });

      fireEvent.change(color, { target: { value } });
      fireEvent.keyDown(color, { key: "Enter" });
    };

    type("gold");
    expect([step(), readSaid().named, screen.getByRole<HTMLInputElement>("textbox", { name: "Color" }).value]).toEqual(["Change color", { color: follow("gold") }, "gold"]);
    expect(screen.getByRole("button", { name: "Pick the color" }).className).toContain("rounded-full");
    type("gold 50%");
    expect(readSaid().named).toEqual({ color: follow("gold", 0x80) });

    act(() => {
      useDocumentStore.getState().change("Add", document => putPiece(document, EPieceKind.BUTTON, { color: 0xF2C14E80 }), null, [], ["button", "button 2"]);
    });
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Color" }).value).toBe("0xF2C14E80");
    type("ink");
    expect([readSaid("button").named, readSaid("button 2").named]).toEqual([{ color: follow("ink") }, { color: follow("ink") }]);
    type("#FF0000");
    expect([readSaid("button").named, readSaid("button 2").named, screen.getByRole("button", { name: "Pick the color" }).className.includes("rounded-full")]).toEqual([undefined, undefined, false]);
  });

  it("should tell what the dots of a ring cost, and have its own text under what it says", () => {
    editPiece(EPieceKind.RADIAL);
    render(<Selected />);

    expect(rows()).toEqual(["Full", "Dots", "Thickness", "Color", "Background", "Middle", "Text", "Text color"]);
    expect(screen.getByText("Takes 25 of the game's 200 sprites.")).toBeDefined();
    expect(screen.getByText("At most 4.9 with 24 dots, so that a gap stays between them.")).toBeDefined();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Dots" }), { key: "Home" });
    expect([step(), readSaid().values.dots]).toEqual(["Change dots", 8]);
    expect(screen.getByText("Takes 9 of the game's 200 sprites.")).toBeDefined();
    expect(screen.getByText("10 TextDraws")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Own" }));
    expect(rows()).toEqual(["Full", "Dots", "Thickness", "Color", "Background", "Middle", "Text", "", "Text color"]);
    fireEvent.change(screen.getByRole("textbox", { name: "Own text" }), { target: { value: "Fuel" } });
    expect(readTextDraw("radial_label").text).toBe("Fuel");
  });

  it("should show what several of one kind share, and take a change for all of them", () => {
    useDocumentStore.getState().open(putPiece(putPiece(nest(), EPieceKind.PANEL, { corner: 2 }), EPieceKind.PANEL, {}, { x: 300, y: 100 }));
    useDocumentStore.getState().select([], ["panel", "panel 2"]);
    render(<Selected />);

    const corner = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Corner" });

    expect(screen.getByText("12 TextDraws")).toBeDefined();
    expect(corner.placeholder).toBe("Mixed");
    fireEvent.change(corner, { target: { value: "4" } });
    fireEvent.keyDown(corner, { key: "Enter" });
    expect(["panel", "panel 2"].map(id => readSaid(id).values.corner)).toEqual([4, 4]);
    expect(screen.getByRole("button", { name: "Group" })).toBeDefined();
  });

  it("should be those of any selection where several kinds are selected, or something else with it", () => {
    useDocumentStore.getState().open(putPiece(putPiece(nest("a"), EPieceKind.PANEL), EPieceKind.FRAME, {}, { x: 300, y: 100 }));
    useDocumentStore.getState().select([], ["panel", "frame"]);

    const { unmount } = render(<Selected />);

    expect(sections()[0]).toBe("Together");
    unmount();

    useDocumentStore.getState().select(["a"], ["panel"]);
    render(<Selected />);
    expect(sections()[0]).toBe("Together");
  });

  it("should say what screen it was made for, and make it for the one that shows", () => {
    editPiece(EPieceKind.PANEL);
    useViewStore.setState({ screen: { width: 1024, height: 768 } });
    render(<Selected />);

    expect(screen.getByText("Made for 16:9, and this screen is 4:3.")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Fit to this screen" }));
    expect(step()).toBe("Fit to the screen");
    expect(screen.queryByText(/Made for/)).toBeNull();
    // The keyboard goes on right after where the button was.
    expect(document.activeElement?.contains(screen.getByRole("button", { name: "Ungroup" }))).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("should list what was changed by hand, and put it back", () => {
    editPiece(EPieceKind.BUTTON);
    selectUnits([toTextDrawUnit("button_fill")]);

    const { unmount } = render(<Selected />);

    expect(sections()[0]).toBe("In a rounded button");
    expect(sections()).toContain("Sprite");
    act(() => useDocumentStore.getState().change("Edit", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_fill" ? { ...textdraw, color: 0xFF0000FF } : textdraw) })));

    const list = screen.getByRole("list", { name: "Changed by hand" });

    expect(within(list).getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual(["button_fillColor"]);
    unmount();

    useDocumentStore.getState().select([], ["button"]);
    render(<Selected />);
    fireEvent.click(screen.getByRole("button", { name: "Put back button_fill: color" }));
    expect(readTextDraw("button_fill").color).toBe(0x2F7DEBFF);
    expect(screen.queryByRole("list", { name: "Changed by hand" })).toBeNull();
  });

  it("should be off while all of it is locked, and say so", () => {
    editPiece(EPieceKind.FRAME);
    useDocumentStore.setState({ locked: new Set(useDocumentStore.getState().selection) });
    render(<Selected />);

    expect(screen.getByRole("spinbutton", { name: "Thickness" }).closest("fieldset")?.disabled).toBe(true);
    expect(screen.getByText("It is locked. Unlock it to change what it is set to.")).toBeDefined();
  });

  it("should have the dots of a ring turned by no key while it is locked", () => {
    editPiece(EPieceKind.RADIAL);
    useDocumentStore.setState({ locked: new Set(useDocumentStore.getState().selection) });
    render(<Selected />);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Dots" }), { key: "End" });

    expect(readSaid().values.dots).toBe(24);
  });

  it("should take the caret for its text when that is asked for", () => {
    editPiece(EPieceKind.WINDOW);
    render(<Selected />);
    act(() => usePropertiesStore.getState().ask("text"));

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Title" });

    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 6]);
    expect(usePropertiesStore.getState().asked).toBeNull();
  });
});
