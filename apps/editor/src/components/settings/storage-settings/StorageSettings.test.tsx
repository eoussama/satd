import type { IStorageSurvey } from "../../../core/types/cleaning.type.ts";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { letModelsGo, letUnusedGo } from "../../../core/cleaning/clean.helper.ts";
import { surveyStorage } from "../../../core/cleaning/survey.helper.ts";
import { EPersistence } from "../../../core/enums/persistence.enum.ts";
import { ESaveStatus } from "../../../core/enums/save-status.enum.ts";
import { EStorageFailure } from "../../../core/enums/storage-failure.enum.ts";
import { askPersistence } from "../../../core/storage/persistence.helper.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import StorageSettings from "./StorageSettings.tsx";



vi.mock("../../../core/cleaning/survey.helper.ts", () => ({ surveyStorage: vi.fn() }));
vi.mock("../../../core/cleaning/clean.helper.ts", () => ({ letUnusedGo: vi.fn(async () => {}), letModelsGo: vi.fn(async () => {}) }));
vi.mock("../../../core/storage/persistence.helper.ts", () => ({ askPersistence: vi.fn(async () => false) }));

const NONE = { count: 0, bytes: 0 };
const SURVEY: IStorageSurvey = {
  projects: { count: 2, bytes: 2048 },
  game: { count: 27, bytes: 4 * 1024 * 1024 },
  models: { count: 6, bytes: 1024 * 1024 },
  customs: NONE,
  pictures: { count: 1, bytes: 1024 * 1024 },
  unused: { models: [], customs: [], pictures: [], ties: [], tally: NONE },
};

/**
 * @description
 * Render the group, once it has looked at the storage
 *
 * @param survey - What the storage holds
 * @returns A promise that settles once it shows
 */
async function mount(survey: IStorageSurvey = SURVEY): Promise<void> {
  vi.mocked(surveyStorage).mockResolvedValue([null, survey]);
  render(<StorageSettings />);
  await act(async () => {});
}

describe("what this browser keeps, in the settings", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should say how much each thing takes, and all of it, without what there is none of", async () => {
    await mount();

    expect(Array.from(document.querySelectorAll("[data-slot=storage-row]"), row => row.textContent)).toEqual([
      "Projects2 projects2 KB",
      "Game files27 files: fonts, sprites and lists4.0 MB",
      "Models6 files of the models your projects show1.0 MB",
      "Backgrounds1 picture1.0 MB",
    ]);
    expect(document.querySelector("[data-slot=storage-total]")?.textContent).toBe("6.0 MB");
    expect(screen.queryByRole("button", { name: "Let go of what no project uses" })).toBeNull();
  });

  it("should let go of what no project uses, and look again", async () => {
    await mount({ ...SURVEY, unused: { ...SURVEY.unused, tally: { count: 3, bytes: 2048 } } });

    expect(screen.getByText(/^3 files, 2 KB, left from projects and models that are gone\./)).toBeDefined();

    vi.mocked(surveyStorage).mockResolvedValue([null, SURVEY]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Let go of what no project uses" })));

    expect(letUnusedGo).toHaveBeenCalledOnce();
    expect(surveyStorage).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button", { name: "Let go of what no project uses" })).toBeNull();
  });

  it("should let go of the models, where there are any", async () => {
    await mount();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Let go of the models" })));

    expect(letModelsGo).toHaveBeenCalledOnce();
  });

  it("should say how long the browser keeps it, and ask for more only where there is more to have", async () => {
    await mount();

    expect(screen.getByText(/^This browser does not say how long it keeps it\./)).toBeDefined();

    act(() => useAppStore.getState().persist(EPersistence.KEPT));

    expect(screen.getByText("Kept until you clear it")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Ask the browser to keep it for good" })).toBeNull();
  });

  it("should say so when the browser does not agree to keep it for good", async () => {
    useAppStore.getState().persist(EPersistence.LOOSE);
    await mount();

    expect(screen.getByText(/^This browser may clear all of it by itself, your projects too: when it runs short of room, and Safari when SATD was not used for a week\./)).toBeDefined();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Ask the browser to keep it for good" })));

    expect(askPersistence).toHaveBeenCalledOnce();
    expect(screen.getByText(/^This browser did not agree to keep it\./)).toBeDefined();
  });

  it("should say why when the storage cannot be looked at", async () => {
    vi.mocked(surveyStorage).mockResolvedValue([new Error("This browser keeps nothing: its storage is turned off, or does not answer."), null]);
    render(<StorageSettings />);
    await act(async () => {});

    expect(screen.getByRole("alert").textContent).toContain("This browser keeps nothing");
  });

  it("should say what to do while the storage is full, and come into view once it shows what is kept", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});

    useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL);
    vi.mocked(surveyStorage).mockResolvedValue([null, SURVEY]);
    render(<StorageSettings />);

    expect(screen.getByText(/^The storage is full\. Let go here of what you can spare\./)).toBeDefined();
    expect(scroll).not.toHaveBeenCalled();

    await act(async () => {});

    expect(scroll).toHaveBeenCalledOnce();
    scroll.mockRestore();
  });
});
