import type { TAnswer } from "../../../core/enums/answer.enum.ts";
import type { IVersionQuestion, TQuestion } from "../../../core/types/question.type.ts";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import QuestionDialog from "./QuestionDialog.tsx";



const QUESTION: TQuestion = {
  title: "Delete Logo?",
  message: "The project is taken out of this browser.",
  confirm: "Delete",
  destructive: true,
  alternative: null,
};

const VERSIONS: IVersionQuestion = {
  title: "Which Speedometer do you want to go on with?",
  message: "The two are not the same.",
  versions: [
    { title: "In this browser", name: "Speedometer", count: 3, changedAt: 2000, outcome: "The file stays as it is.", choose: "Use this browser's" },
    { title: "In the file", name: "Speedometer", count: 2, changedAt: 1000, outcome: "It takes the place of the other.", choose: "Use the file's" },
  ],
  alternative: "Open the file as another project",
};

/**
 * @description
 * Ask a question of the rendered dialog
 *
 * @param question - What to ask
 * @returns The promise of the answer
 */
function ask(question: TQuestion = QUESTION): Promise<TAnswer> {
  let answer: Promise<TAnswer> = Promise.resolve(EAnswer.CANCEL);

  act(() => {
    answer = useDialogStore.getState().ask(question);
  });

  return answer;
}

describe("the question dialog", () => {
  it("should show nothing while nothing is asked", () => {
    render(<QuestionDialog />);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("should ask what it is told to, named by what is asked and described by what going ahead does", () => {
    render(<QuestionDialog />);
    void ask();

    const dialog = screen.getByRole("alertdialog", { name: "Delete Logo?" });

    expect(dialog.getAttribute("aria-describedby")).toBe(screen.getByText("The project is taken out of this browser.").id);
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Cancel", "Delete"]);
  });

  it("should answer that it goes ahead, and close", async () => {
    render(<QuestionDialog />);

    const answer = ask();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await expect(answer).resolves.toBe(EAnswer.CONFIRM);
    expect(useDialogStore.getState().question).toBeNull();
  });

  it("should answer that nothing is to be done from its Cancel button", async () => {
    render(<QuestionDialog />);

    const answer = ask();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await expect(answer).resolves.toBe(EAnswer.CANCEL);
  });

  it("should offer the other way to go ahead when the question has one", async () => {
    render(<QuestionDialog />);

    const answer = ask({ ...QUESTION, title: "Save the changes?", confirm: "Save", destructive: false, alternative: "Don't save" });

    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Cancel", "Don't save", "Save"]);

    fireEvent.click(screen.getByRole("button", { name: "Don't save" }));

    await expect(answer).resolves.toBe(EAnswer.ALTERNATIVE);
  });

  it("should show that going ahead loses something, and not when it does not", () => {
    render(<QuestionDialog />);
    void ask();

    expect(screen.getByRole("button", { name: "Delete" }).className).toContain("text-destructive");

    void ask({ ...QUESTION, confirm: "Save", destructive: false });

    expect(screen.getByRole("button", { name: "Save" }).className).not.toContain("text-destructive");
  });

  it("should set two versions side by side, with a mark on the newer and a button to go on with each", async () => {
    render(<QuestionDialog />);

    const first = ask(VERSIONS);

    expect(screen.getByRole("region", { name: /^In this browser/ }).textContent).toContain("Newer");
    expect(screen.getByRole("region", { name: /^In the file/ }).textContent).not.toContain("Newer");
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Use this browser's", "Use the file's", "Open the file as another project", "Cancel"]);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Cancel"));

    fireEvent.click(screen.getByRole("button", { name: "Use this browser's" }));
    await expect(first).resolves.toBe(EAnswer.FIRST);

    const second = ask({ ...VERSIONS });

    fireEvent.click(screen.getByRole("button", { name: "Use the file's" }));
    await expect(second).resolves.toBe(EAnswer.SECOND);

    const third = ask({ ...VERSIONS });

    fireEvent.click(screen.getByRole("button", { name: "Open the file as another project" }));
    await expect(third).resolves.toBe(EAnswer.ALTERNATIVE);
  });
});
