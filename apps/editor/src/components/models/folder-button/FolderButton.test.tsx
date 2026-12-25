import { EGameProblemCode } from "@satd/game";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { bringFolderBack } from "../../../core/game/game.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import FolderButton from "./FolderButton.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({ bringFolderBack: vi.fn(async () => {}) }));

describe("the button that brings the game folder back", () => {
  beforeEach(() => {
    vi.mocked(bringFolderBack).mockClear();
    useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AWAY });
  });

  it("should bring the folder back", () => {
    render(<FolderButton />);
    fireEvent.click(screen.getByRole("button", { name: "Bring the folder back" }));

    expect(bringFolderBack).toHaveBeenCalledOnce();
  });

  it("should say that the folder is read again when it was never looked through for models", () => {
    useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.UNREAD });
    render(<FolderButton />);

    expect(screen.getByRole("button").textContent).toBe("Read the folder again");
  });

  it("should say that the folder is read again when the browser lost files it kept", () => {
    useGameStore.getState().complain([{ code: EGameProblemCode.UNREADABLE_FILE, path: "anim/ped.ifp", message: "anim/ped.ifp could not be read." }]);
    render(<FolderButton />);

    expect(screen.getByRole("button").textContent).toBe("Read the folder again");
  });

  it("should wait while a folder is being read", () => {
    render(<FolderButton />);
    act(() => useGameStore.getState().begin());

    expect(screen.getByRole("button").hasAttribute("data-disabled")).toBe(true);
  });
});
