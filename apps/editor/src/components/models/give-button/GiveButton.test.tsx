import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { askForCustomFiles } from "../../../core/custom/custom.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { createCustom } from "../../../test/custom.ts";
import GiveButton from "./GiveButton.tsx";



vi.mock("../../../core/custom/custom.helper.ts", () => ({ askForCustomFiles: vi.fn(async () => {}) }));

describe("the button that asks for the files of a custom model", () => {
  beforeEach(() => useCustomStore.getState().open([createCustom(-2000)]));

  it("should ask for the files of the model", () => {
    useCustomStore.getState().settle([{ model: -2000, isMissing: true, problem: null }]);
    render(<GiveButton model={-2000} />);
    fireEvent.click(screen.getByRole("button", { name: "Give its files" }));

    expect(askForCustomFiles).toHaveBeenCalledExactlyOnceWith(createCustom(-2000));
  });

  it("should not be there for a model whose files are here, or that is no custom model of the project", () => {
    useCustomStore.getState().settle([{ model: -2000, isMissing: true, problem: null }]);
    render(<GiveButton model={411} />);
    expect(screen.queryByRole("button")).toBeNull();

    render(<GiveButton model={-2000} />);
    act(() => useCustomStore.getState().settle([{ model: -2000, isMissing: false, problem: null }]));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
