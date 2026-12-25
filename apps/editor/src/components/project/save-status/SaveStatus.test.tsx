import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ESaveStatus } from "../../../core/enums/save-status.enum.ts";
import { EStorageFailure } from "../../../core/enums/storage-failure.enum.ts";
import { readProjectMark } from "../../../core/project/mark.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SaveStatus from "./SaveStatus.tsx";



/**
 * @description
 * Render the saving of the status bar
 *
 * @returns What says the saving
 */
function mount(): HTMLElement {
  render(
    <TooltipProvider>
      <SaveStatus />
    </TooltipProvider>,
  );

  return document.querySelector<HTMLElement>("[data-slot=save-status]")!;
}

describe("the saving in the status bar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should say that everything is saved, and offer nothing to do", () => {
    const status = mount();

    expect(status.textContent).toBe("Saved");
    expect(status.getAttribute("data-tone")).toBe("done");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should not tell whoever does not see it of every saving, which would be told after every change", () => {
    mount();
    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.querySelector("[aria-live]")).toBeNull();
  });

  it("should say that the project is being saved while it is", () => {
    const status = mount();

    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(status.textContent).toBe("Saving");
    expect(status.getAttribute("data-tone")).toBe("busy");
  });

  it("should name the file the project is saved to", () => {
    mount();
    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saved to hud.satd.json");
  });

  it("should say when the file is behind, and save the file when it is clicked", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    mount();
    act(() => useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() }));
    act(() => useViewStore.getState().setScreen({ width: 1280, height: 720 }));

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("hud.satd.json has unsaved changes");

    fireEvent.click(screen.getByRole("button", { name: "hud.satd.json has unsaved changes" }));

    await vi.waitFor(() => expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saved to hud.satd.json"));

    expect(click).toHaveBeenCalledOnce();
  });

  it("should say why the browser did not keep the project, and offer to save it to a file", () => {
    mount();
    act(() => useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.UNAVAILABLE));

    expect(screen.getByRole("button", { name: "Not saved: this browser keeps nothing" })).toBeDefined();
    expect(document.querySelector("[data-slot=save-status]")?.getAttribute("data-tone")).toBe("failed");
  });

  it("should tell whoever does not see it at once that the project could not be kept, and what that means", () => {
    mount();
    act(() => useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL));

    expect(screen.getByRole("alert").textContent).toBe("Not saved: the storage of this browser is full. Your work is only in this window. Save it to a file to keep it.");
  });
});
