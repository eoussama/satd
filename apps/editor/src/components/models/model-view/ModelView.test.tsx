import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { createTextDraw, EFont, toFloat32 } from "@satd/model";
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EPreviewLack } from "../../../core/enums/preview-lack.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { PREVIEWS, resetPreviews } from "../../../core/preview/previews.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { usePreviewStore } from "../../../state/preview.state.ts";
import { getRecording } from "../../../test/context.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import { turnOverInFirefox } from "../../../test/wheel.ts";
import ModelView from "./ModelView.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

const PICTURE = { width: 2, height: 2, pixels: new Uint8Array(16) };

/**
 * @description
 * The view of the first of what is selected
 *
 * @param props - What is selected
 * @returns The rendered view
 */
function First(props: ITextDrawsProps): JSX.Element {
  return <ModelView textdraw={props.textdraws[0] ?? createTextDraw({ id: "none", name: "None", font: EFont.PREVIEW })} />;
}

/**
 * @description
 * Find the picture of the view, which is what is dragged
 *
 * @returns The picture
 */
function view(): HTMLElement {
  return screen.getByLabelText(/^Infernus/);
}

/**
 * @description
 * Read how the previews of the document are turned
 *
 * @returns The three angles of each
 */
function angles(): Array<Array<number>> {
  return readTextDraws().map(({ preview: { rotation } }) => [rotation.x, rotation.y, rotation.z]);
}

/**
 * @description
 * Count the steps that can be undone
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("the small view of a model", () => {
  beforeEach(() => {
    useGameStore.getState().take(TEST_REPORT);
    PREVIEWS.set("a", PICTURE);
  });

  afterEach(() => {
    resetPreviews();
  });

  it("should show the picture the preview has, and each one that follows", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });

    const canvas = document.querySelector("canvas")!;
    const drawn = (): number => getRecording(canvas).calls.filter(call => call.method === "putImageData").length;

    expect(drawn()).toBe(1);

    act(() => useGameStore.getState().bump());
    expect(drawn()).toBe(1);

    PREVIEWS.set("a", { ...PICTURE });
    act(() => useGameStore.getState().bump());
    expect(drawn()).toBe(2);
  });

  it("should turn everything that is selected with a drag, each from how it was, as one step", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } }, { id: "b", preview: { model: 7, rotation: { x: 10, y: 0, z: 0 } } });

    const before = steps();

    fireEvent.pointerDown(view(), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 110, clientY: 104 });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 130, clientY: 105 });
    expect(angles()).toEqual([[-5, 0, 30], [5, 0, 30]]);

    fireEvent.pointerUp(view(), { pointerId: 1 });
    expect(steps()).toBe(before + 1);
    expect(useDocumentStore.getState().history.gesture).toBeNull();

    act(() => useDocumentStore.getState().undo());
    expect(angles()).toEqual([[0, 0, 0], [10, 0, 0]]);
  });

  it("should roll the model with Shift held", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });
    fireEvent.pointerDown(view(), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 120, clientY: 130, shiftKey: true });

    expect(angles()).toEqual([[0, -20, 0]]);
    fireEvent.pointerUp(view(), { pointerId: 1 });
  });

  it("should not turn the model with Control held on a Mac, where that is a right click", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    renderSelected(First, { id: "a", preview: { model: 411 } });
    fireEvent.pointerDown(view(), { button: 0, pointerId: 1, clientX: 100, clientY: 100, ctrlKey: true });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 120, clientY: 130 });

    expect(angles()).toEqual([[0, 0, 0]]);

    vi.unstubAllGlobals();
  });

  it("should give a drag up on Escape, and make no step of a click", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });

    const before = steps();

    fireEvent.pointerDown(view(), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 120, clientY: 100 });
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 150, clientY: 100 });
    fireEvent.pointerUp(view(), { pointerId: 1 });
    fireEvent.pointerDown(view(), { button: 0, pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(view(), { pointerId: 2 });

    expect(angles()).toEqual([[0, 0, 0]]);
    expect(steps()).toBe(before);
  });

  it("should move the camera with the wheel, a run of notches as one step", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });

    const before = steps();

    fireEvent.wheel(view(), { deltaY: 100 });
    fireEvent.wheel(view(), { deltaY: 100 });

    expect(readTextDraws()[0]?.preview.zoom).toBe(toFloat32(1.21));
    expect(steps()).toBe(before + 1);
  });

  it("should move the camera no further with a trackpad, which tells of a notch in many small turns", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });

    for (let turn = 0; turn < 60; turn++) {
      fireEvent.wheel(view(), { deltaY: 2 });
    }

    expect(readTextDraws()[0]?.preview.zoom).toBe(toFloat32(1.1));
  });

  it("should move the camera with every notch in Firefox, however few lines the system gives one", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });
    act(() => turnOverInFirefox(view(), 3));

    expect(readTextDraws()[0]?.preview.zoom).toBe(toFloat32(1.1));
  });

  it("should leave the wheel to the panel while that is being scrolled", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });
    fireEvent.scroll(document.body);
    fireEvent.wheel(view(), { deltaY: 100 });

    expect(readTextDraws()[0]?.preview.zoom).toBe(1);
  });

  it("should turn and zoom from the keyboard, and leave the keys of shortcuts alone", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });
    fireEvent.keyDown(view(), { key: "ArrowRight" });
    fireEvent.keyDown(view(), { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(view(), { key: "-" });
    fireEvent.keyDown(view(), { key: "-", ctrlKey: true });

    expect(angles()).toEqual([[-45, 0, 5]]);
    expect(readTextDraws()[0]?.preview.zoom).toBe(toFloat32(1.1));
  });

  it("should turn it to a ready view, which is marked", () => {
    renderSelected(First, { id: "a", preview: { model: 411 } });

    expect(screen.getByRole("button", { name: "Front, turn it to its front" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Back, turn it to its back" }));

    expect(angles()).toEqual([[0, 0, 180]]);
    expect(screen.getByRole("button", { name: "Front, turn it to its front" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Back, turn it to its back" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("should lead to the game files while nothing is known of the game, with the name of the model", () => {
    useGameStore.getState().take(null);
    PREVIEWS.clear();
    renderSelected(First, { id: "a", preview: { model: 411 } });

    expect(view().textContent).toContain("Infernus (411)");
    fireEvent.click(screen.getByRole("button", { name: "Game files" }));
    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });
  });

  it("should have nothing to drag without a picture, and say that there is none once that is known", () => {
    PREVIEWS.clear();
    renderSelected(First, { id: "a", preview: { model: 411 } });
    expect(view().textContent).toBe("Infernus (411)");

    act(() => usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] }));
    expect(view().textContent).toContain("No picture");

    fireEvent.pointerDown(view(), { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(view(), { pointerId: 1, clientX: 130, clientY: 100 });
    expect(angles()).toEqual([[0, 0, 0]]);
  });
});
