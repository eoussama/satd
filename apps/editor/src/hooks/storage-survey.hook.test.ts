import type { IStorageSurvey } from "../core/types/cleaning.type.ts";

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { surveyStorage } from "../core/cleaning/survey.helper.ts";
import { useGameStore } from "../state/game.state.ts";
import { TEST_REPORT } from "../test/report.ts";
import { useStorageSurvey } from "./storage-survey.hook.ts";



vi.mock("../core/cleaning/survey.helper.ts", () => ({ surveyStorage: vi.fn() }));

const SURVEY = { projects: { count: 1, bytes: 10 } } as IStorageSurvey;

describe("useStorageSurvey", () => {
  beforeEach(() => {
    vi.mocked(surveyStorage).mockReset();
    vi.mocked(surveyStorage).mockResolvedValue([null, SURVEY]);
  });

  it("should know nothing before it has looked, and what was found then", async () => {
    const { result } = renderHook(() => useStorageSurvey());

    expect(result.current).toMatchObject({ survey: null, failure: null });
    await act(async () => {});
    expect(result.current.survey).toBe(SURVEY);
  });

  it("should look again when it is told to, and once other files of the game are kept", async () => {
    const { result } = renderHook(() => useStorageSurvey());

    await act(async () => result.current.look());
    expect(surveyStorage).toHaveBeenCalledTimes(2);

    await act(async () => useGameStore.getState().take(TEST_REPORT));
    expect(surveyStorage).toHaveBeenCalledTimes(3);
  });

  it("should say why it cannot look", async () => {
    vi.mocked(surveyStorage).mockResolvedValue([new Error("No."), null]);

    const { result } = renderHook(() => useStorageSurvey());

    await act(async () => {});

    expect(result.current).toMatchObject({ survey: null, failure: "No." });
  });
});
