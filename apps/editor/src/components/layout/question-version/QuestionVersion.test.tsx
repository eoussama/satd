import type { IVersion } from "../../../core/types/question.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import QuestionVersion from "./QuestionVersion.tsx";



const VERSION: IVersion = {
  title: "In the file",
  name: "Speedometer",
  count: 12,
  changedAt: Date.now() - 3 * 60 * 60 * 1000,
  outcome: "It takes the place of the one in this browser.",
  choose: "Use the file's",
};

describe("a version of a project in a question", () => {
  it("should say where it is, what it holds, when it was changed and what becomes of the other", () => {
    render(<QuestionVersion version={VERSION} newer={false} onChoose={() => {}} />);

    const { textContent } = screen.getByRole("region", { name: "In the file" });

    expect(textContent).toContain("Speedometer");
    expect(textContent).toContain("12 TextDraws");
    expect(textContent).toContain("Changed 3 hours ago");
    expect(textContent).toContain("It takes the place of the one in this browser.");
  });

  it("should carry a mark when it is the newer one", () => {
    render(<QuestionVersion version={VERSION} newer onChoose={() => {}} />);

    expect(screen.getByText("Newer")).toBeDefined();
  });

  it("should be gone on with from its button", () => {
    const onChoose = vi.fn();

    render(<QuestionVersion version={VERSION} newer={false} onChoose={onChoose} />);
    fireEvent.click(screen.getByRole("button", { name: "Use the file's" }));

    expect(onChoose).toHaveBeenCalledOnce();
  });
});
