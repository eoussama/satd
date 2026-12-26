import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reloadIntoUpdate } from "../../../core/app/worker.helper.ts";
import { EPartFailure } from "../../../core/enums/part-failure.enum.ts";
import { PartError } from "../../../core/errors/part.error.ts";
import LoadFailure from "./LoadFailure.tsx";



vi.mock("../../../core/app/worker.helper.ts", () => ({ reloadIntoUpdate: vi.fn(async () => {}) }));

describe("what stands for a part that could not be loaded", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should say what is missing, and try again when asked to", () => {
    const onRetry = vi.fn();

    render(<LoadFailure what="The text" error={new PartError(EPartFailure.UNREACHED)} onRetry={onRetry} />);

    expect(screen.getByRole("alert").textContent).toContain("The text could not be loaded. Check the connection and try again.");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("should say that the editor was updated, and reload it when asked to", () => {
    render(<LoadFailure what="The text" error={new PartError(EPartFailure.REPLACED)} onRetry={() => {}} />);

    expect(screen.getByRole("alert").textContent).toContain("The text could not be loaded. SATD was updated since this window was opened.");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reload" }));

    expect(reloadIntoUpdate).toHaveBeenCalledOnce();
  });

  it("should offer nothing but to reload where trying again is of no use", () => {
    render(<LoadFailure what="The text" error={new PartError(EPartFailure.HELD)} onRetry={() => {}} />);

    expect(screen.getByRole("alert").textContent).toContain("The text could not be loaded. Reload SATD to try again: your project is kept.");
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Reload"]);
  });
});
