import type { TCommand } from "../core/enums/command.enum.ts";

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addNewTextDraw } from "../core/commands/create.helper.ts";
import { ECommand } from "../core/enums/command.enum.ts";
import { EHalf } from "../core/enums/half.enum.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { ETextDrawKind } from "../core/enums/textdraw-kind.enum.ts";
import { toggleHalf } from "../core/panel/half.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useToolStore } from "../state/tool.state.ts";
import { useCommand } from "./command.hook.ts";



describe("useCommand", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should give the title of the command", () => {
    const { result } = renderHook(() => useCommand(ECommand.SELECT_ALL));

    expect(result.current.title).toBe("Select all");
  });

  it("should write the shortcut the way the user's platform writes one", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });

    expect(renderHook(() => useCommand(ECommand.REDO)).result.current.shortcut).toBe("Ctrl+Shift+Z");

    vi.stubGlobal("navigator", { platform: "MacIntel" });

    expect(renderHook(() => useCommand(ECommand.REDO)).result.current.shortcut).toBe("⇧⌘Z");
  });

  it("should show the shortcut the user gave the command, as soon as they do", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });

    const { result } = renderHook(() => useCommand(ECommand.UNDO));

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] }));

    expect(result.current.shortcut).toBe("Ctrl+U");

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [] }));

    expect(result.current.shortcut).toBeNull();
  });

  it("should give no shortcut for a command nothing runs", () => {
    const { result } = renderHook(() => useCommand(ECommand.TOGGLE_SCOPE));

    expect(result.current.shortcut).toBeNull();
  });

  it("should tell whether the command is available, as soon as that changes", () => {
    const { result } = renderHook(() => useCommand(ECommand.UNDO));

    expect(result.current.available).toBe(false);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(result.current.available).toBe(true);

    act(() => useDocumentStore.getState().undo());

    expect(result.current.available).toBe(false);
  });

  it("should follow a command that has nothing else to show than whether it is available", () => {
    const { result } = renderHook(() => useCommand(ECommand.DELETE));

    expect(result.current.available).toBe(false);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(result.current.available).toBe(true);

    act(() => useDocumentStore.getState().select([]));

    expect(result.current.available).toBe(false);
  });

  it("should follow what the command would act on while the command stays available", () => {
    const { result } = renderHook(() => useCommand(ECommand.UNDO));

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(result.current.detail).toBe("Add text");

    act(() => useDocumentStore.getState().change("Rename document", document => ({ ...document, name: "Speedometer" })));

    expect(result.current.available).toBe(true);
    expect(result.current.detail).toBe("Rename document");
  });

  it("should tell what the command would act on, and nothing for a command that says none", () => {
    const undo = renderHook(() => useCommand(ECommand.UNDO));
    const remove = renderHook(() => useCommand(ECommand.DELETE));

    expect(undo.result.current.detail).toBeNull();

    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(undo.result.current.detail).toBe("Add text");
    expect(remove.result.current.detail).toBeNull();
  });

  it("should tell whether what the command toggles is on, and nothing for a command that toggles nothing", () => {
    const toggle = renderHook(() => useCommand(ECommand.TOGGLE_LAYERS));
    const undo = renderHook(() => useCommand(ECommand.UNDO));

    expect(toggle.result.current.active).toBe(true);
    expect(undo.result.current.active).toBeNull();

    act(() => toggleHalf(EHalf.LAYERS));

    expect(toggle.result.current.active).toBe(false);
  });

  it("should run the command", () => {
    const { result } = renderHook(() => useCommand(ECommand.NEW_TEXTDRAW));

    act(() => result.current.run());

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.TEXT);
  });

  it("should run nothing when the command is not available", () => {
    const { result } = renderHook(() => useCommand(ECommand.UNDO));
    const { history } = useDocumentStore.getState();

    act(() => result.current.run());

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should not render again for a change that leaves what it shows as it was", () => {
    let renders = 0;

    renderHook(() => {
      renders += 1;

      return useCommand(ECommand.TOGGLE_LAYERS);
    });

    const before = renders;

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(renders).toBe(before);
  });

  it("should throw for an id the editor has no command under", () => {
    expect(() => renderHook(() => useCommand("edit.nothing" as TCommand))).toThrow("edit.nothing");
  });
});
