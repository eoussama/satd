import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { findRow } from "../../test/menu.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { letModelsGo, letUnusedGo } from "../cleaning/clean.helper.ts";
import { removeCustom } from "../custom/custom.helper.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { EPersistence } from "../enums/persistence.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { pickFiles } from "../file/file.helper.ts";
import { forgetGame, readGameAgain, takeGameInput } from "../game/game.helper.ts";
import { listCustomItems, listGameItems, listStorageItems } from "./game.helper.ts";



vi.mock(import("../game/game.helper.ts"), async original => ({ ...await original(), forgetGame: vi.fn(), readGameAgain: vi.fn(), takeGameInput: vi.fn() }));
vi.mock(import("../cleaning/clean.helper.ts"), async original => ({ ...await original(), letModelsGo: vi.fn(), letUnusedGo: vi.fn() }));
vi.mock(import("../custom/custom.helper.ts"), async original => ({ ...await original(), removeCustom: vi.fn() }));
vi.mock(import("../file/file.helper.ts"), async original => ({ ...await original(), pickFiles: vi.fn() }));

describe("the game in the command menu", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should ask for the files while none are known, and say so of what needs them", async () => {
    const file = new File([], "fonts.txd");

    vi.mocked(pickFiles).mockResolvedValue([file]);
    findRow(listGameItems(), "game:choose-files").run?.();
    await vi.waitFor(() => expect(takeGameInput).toHaveBeenCalledWith([file], EGameReading.REPLACE));

    expect(findRow(listGameItems(), "game:forget").problem).toBe("There are no game files yet");
    expect(findRow(listGameItems(), "game:again").problem).toBe("There are no game files yet");
  });

  it("should read nothing when the user gives up on picking", async () => {
    vi.mocked(pickFiles).mockResolvedValue([]);
    findRow(listGameItems(), "game:choose-files").run?.();
    await Promise.resolve();

    expect(takeGameInput).not.toHaveBeenCalled();
  });

  it("should read it again, use another folder and forget it once files are known", () => {
    useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AT_HAND });

    expect(listGameItems().map(item => item.id)).toEqual(["game:again", "game:replace", "game:back", "game:forget"]);
    expect(findRow(listGameItems(), "game:back").problem).toBe("It is within reach");

    findRow(listGameItems(), "game:again").run?.();

    expect(readGameAgain).toHaveBeenCalledTimes(1);
    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });

    findRow(listGameItems(), "game:replace").run?.();

    expect(useGameStore.getState().asking).toBe(EGameReading.REPLACE);

    findRow(listGameItems(), "game:forget").run?.();

    expect(forgetGame).toHaveBeenCalledTimes(1);
  });

  it("should bring the folder back only when it is out of reach, and nothing while one is being read", () => {
    useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AWAY });

    expect(findRow(listGameItems(), "game:back").problem).toBeNull();

    useGameStore.getState().begin();

    expect(listGameItems().every(item => item.problem === "Your game's files are being read")).toBe(true);
  });

  it("should make room, and ask the browser to keep it only when it can be asked", () => {
    findRow(listStorageItems(), "storage:unused").run?.();
    findRow(listStorageItems(), "storage:models").run?.();

    expect(letUnusedGo).toHaveBeenCalledTimes(1);
    expect(letModelsGo).toHaveBeenCalledTimes(1);
    expect(findRow(listStorageItems(), "storage:persist").problem).toBe("This browser does not say how long it keeps it");

    useAppStore.getState().persist(EPersistence.KEPT);

    expect(findRow(listStorageItems(), "storage:persist").problem).toBe("This browser keeps it already");

    useAppStore.getState().persist(EPersistence.LOOSE);

    expect(findRow(listStorageItems(), "storage:persist").problem).toBeNull();
  });

  it("should lead to the custom models, give one its files and take one out", () => {
    const entry = { model: -2000, base: 1337, shape: { name: "crate.dff", size: 1, hash: "a".repeat(64) }, textures: { name: "crate.txd", size: 1, hash: "b".repeat(64) } };

    findRow(listCustomItems(), "customs:open").run?.();

    expect(useDialogStore.getState().customs).toBe(true);

    useCustomStore.getState().open([entry]);

    expect(findRow(listCustomItems(), "customs:give:-2000").title).toBe("Give crate other files");

    findRow(listCustomItems(), "customs:give:-2000").run?.();

    expect(useDialogStore.getState().giving).toBe(-2000);

    findRow(listCustomItems(), "customs:remove:-2000").run?.();

    expect(removeCustom).toHaveBeenCalledWith(entry);
  });
});
