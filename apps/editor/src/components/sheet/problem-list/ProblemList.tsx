import type { JSX } from "react";

import type { IProblemListProps } from "../../../core/types/props/problem-list.props.type.ts";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState } from "react";
import { getNoteHeight } from "../../../core/code/note.helper.ts";
import NoteList from "../../generic/note-list/NoteList.tsx";



/**
 * @description
 * How many lines a problem is given for what it says
 */
const PROBLEM_LINES = 2;

/**
 * @description
 * How many problems show at once. The others are scrolled to, so that the text keeps the room.
 */
const PROBLEMS_SHOWN = 3;

/**
 * @description
 * What is wrong with the text, in a list under it: the line each problem is on, the TextDraw it is about and what is said of it.
 * A click on one goes to it. The bar over the list tells how many there are, and stays where it is when there are none,
 * so that the text does not move as problems come and go under what is typed. A click on it puts the list away.
 *
 * @param props - The problem list props
 * @returns The rendered bar and list
 */
function ProblemList(props: IProblemListProps): JSX.Element {
  const { problems, onPick } = props;
  const [open, setOpen] = useState(true);
  const notes = useMemo(() => problems.map(({ line, message, name, severity }, index) => ({ key: String(index), severity, title: `Line ${line}`, place: name, message })), [problems]);
  const count = problems.length;
  const said = count === 0 ? "No problems" : `${count} ${count === 1 ? "problem" : "problems"}`;

  return (
    <section aria-label="Problems" className="relative flex shrink-0 flex-col border-t">
      {/* It stands beside the button: what tells of itself inside one leaves the button without a name. */}
      <p role="status" className="sr-only">{said}</p>

      <button
        type="button"
        aria-expanded={open && count > 0}
        disabled={count === 0}
        className="flex h-7 items-center justify-between px-3 text-xs font-medium outline-none not-disabled:hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default disabled:font-normal disabled:text-muted-foreground"
        onClick={() => setOpen(!open)}
      >
        {said}
        {count > 0 && (open ? <ChevronDown className="size-3.5 text-muted-foreground" /> : <ChevronUp className="size-3.5 text-muted-foreground" />)}
      </button>

      {open && count > 0 && (
        <div className="border-t" style={{ height: Math.min(count, PROBLEMS_SHOWN) * getNoteHeight(PROBLEM_LINES) }}>
          <NoteList
            label="Problems of the text"
            notes={notes}
            lines={PROBLEM_LINES}
            picked={null}
            onPick={({ key }) => {
              const problem = problems[Number(key)];

              if (problem !== undefined) {
                onPick(problem);
              }
            }}
          />
        </div>
      )}
    </section>
  );
}

export default ProblemList;
