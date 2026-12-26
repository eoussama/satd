import type { JSX } from "react";

import type { INoteListProps } from "../../../core/types/props/note-list.props.type.ts";

import { getNoteHeight } from "../../../core/code/note.helper.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useVirtualList } from "../../../hooks/virtual-list.hook.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";



/**
 * @description
 * How what a note says is cut, by how many lines it is given
 */
const CUTS = { 1: "line-clamp-1", 2: "line-clamp-2", 3: "line-clamp-3" } as const;

/**
 * @description
 * A list of what there is to say of some code: how much each note matters, what it is about, where that is, and what is said.
 * A click on a note picks it, for whoever shows the list to show what it is about. Every row is as tall as the lines
 * a note is given, and only the rows in view are rendered, since a whole script can have thousands.
 *
 * @param props - The note list props
 * @returns The rendered list
 */
function NoteList(props: INoteListProps): JSX.Element {
  const { label, notes, lines, picked, onPick } = props;
  const rowHeight = getNoteHeight(lines);
  const { ref, window, height } = useVirtualList<HTMLUListElement>(notes.length, rowHeight, 4);

  return (
    <ul ref={ref} aria-label={label} className="relative h-full overflow-x-hidden overflow-y-auto">
      <li aria-hidden="true" role="presentation" style={{ height }} />

      {notes.slice(window.start, window.end).map((note, offset) => (
        <li key={note.key} className="absolute inset-x-0" style={{ top: (window.start + offset) * rowHeight, height: rowHeight }}>
          <button
            type="button"
            title={note.message}
            aria-current={note.key === picked || undefined}
            data-severity={formatSeverity(note.severity).toLowerCase()}
            className="group/note flex size-full items-start gap-2 border-b px-3 py-1.5 text-left text-xs transition-colors hover:bg-muted focus-frame [--frame-offset:-2px] aria-[current]:bg-primary/25 aria-[current]:shadow-[inset_2px_0_0_var(--primary)] aria-[current]:hover:bg-primary/35"
            onClick={() => onPick(note)}
          >
            <IssueMark severity={note.severity} className="mt-px" />

            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 justify-between gap-3">
                <span className="truncate font-medium">
                  <span className="sr-only">{`${formatSeverity(note.severity)}: `}</span>
                  {note.title}
                </span>
                {note.place !== null && <span className="shrink-0 text-muted-foreground tabular-nums group-aria-[current]/note:text-foreground/80">{note.place}</span>}
              </span>

              <span className={cn("text-muted-foreground group-aria-[current]/note:text-foreground/80", CUTS[lines])}>{note.message}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default NoteList;
