import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ESaveStatus } from "../../../core/enums/save-status.enum.ts";
import { EStorageFailure } from "../../../core/enums/storage-failure.enum.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { createProjectFile } from "../../../test/file.ts";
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

  it("should tell whoever does not see it that the project is not kept, and not of every saving, which would be told after every change", () => {
    mount();

    const live = document.querySelector("[aria-live=polite]");

    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(live?.textContent).toBe("");

    act(() => useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL));

    expect(live?.textContent).toBe("Not saved: the storage of this browser is full");
  });

  it("should say that the project is being saved while it is", () => {
    const status = mount();

    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(status.textContent).toBe("Saving");
    expect(status.getAttribute("data-tone")).toBe("busy");
  });

  it("should name the file the project is saved to", () => {
    mount();
    act(() => useProjectStore.getState().attach(createProjectFile()));

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saved to hud.satd.json");
  });

  it("should say when the file is behind, and save the file when it is clicked", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    mount();
    act(() => useProjectStore.getState().attach(createProjectFile()));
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
});
