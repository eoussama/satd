import type { JSX } from "react";

import type { IProblemListProps } from "../../../core/types/props/problem-list.props.type.ts";

import { t } from "@satd/language";
import { useMemo } from "react";
import NoteDrawer from "../../generic/note-drawer/NoteDrawer.tsx";



/**
 * @description
 * What is wrong with the text, in a list under it: the line each problem is on, the TextDraw it is about and what is said of it.
 * A click on one goes to it. The bar over the list tells how many there are, and stays when there are none.
 *
 * @param props - The problem list props
 * @returns The rendered bar and list
 */
function ProblemList(props: IProblemListProps): JSX.Element {
  const { problems, onPick } = props;
  const notes = useMemo(() => problems.map(({ line, message, name, severity }, index) => ({ key: String(index), severity, title: t("common.line", { line }), place: name, message })), [problems]);
  const count = problems.length;

  return (
    <NoteDrawer
      label={t("sheet.problemList.problems")}
      listLabel={t("sheet.problemsOfTheText")}
      said={count === 0 ? t("sheet.problemList.noProblems") : t("common.problems", { count })}
      notes={notes}
      picked={null}
      onPick={({ key }) => {
        const problem = problems[Number(key)];

        if (problem !== undefined) {
          onPick(problem);
        }
      }}
    />
  );
}

export default ProblemList;
