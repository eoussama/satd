import type { JSX } from "react";

import type { INoteDrawerProps } from "../../../core/types/props/note-drawer.props.type.ts";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { getNoteHeight } from "../../../core/code/note.helper.ts";
import NoteList from "../note-list/NoteList.tsx";



/**
 * @description
 * How many lines a note is given for what it says
 */
const NOTE_LINES = 2;

/**
 * @description
 * How many notes show at once. The others are scrolled to, so that the code over them keeps the room.
 */
const NOTES_SHOWN = 3;

/**
 * @description
 * How much of the window the list takes at most, as CSS. In a low one, or one that is zoomed in, three notes would leave no more than a few lines of code.
 */
const LIST_MAX = "30vh";

/**
 * @description
 * What there is to say of the code over it, in a list under a bar that tells how many notes there are. The bar stays where it is
 * when there are none, so that the code does not move as they come and go under what changes. A click on it puts the list away.
 *
 * @param props - The note drawer props
 * @returns The rendered bar and list
 */
function NoteDrawer(props: INoteDrawerProps): JSX.Element {
  const { label, listLabel, said, notes, picked, children, onPick } = props;
  const [open, setOpen] = useState(true);
  const isEmpty = notes.length === 0;

  return (
    <section aria-label={label} className="relative flex shrink-0 flex-col border-t">
      {/* It stands beside the button: what tells of itself inside one leaves the button without a name. */}
      <p role="status" className="sr-only">{said}</p>

      <button
        type="button"
        aria-expanded={open && !isEmpty}
        disabled={isEmpty}
        className="flex h-7 items-center gap-2 px-3 text-xs font-medium outline-none not-disabled:hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default disabled:font-normal disabled:text-muted-foreground"
        onClick={() => setOpen(!open)}
      >
        <span className="mr-auto min-w-0 truncate">{said}</span>
        {children}
        {!isEmpty && (open ? <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /> : <ChevronUp className="size-3.5 shrink-0 text-muted-foreground" />)}
      </button>

      {open && !isEmpty && (
        <div className="border-t" style={{ height: `min(${Math.min(notes.length, NOTES_SHOWN) * getNoteHeight(NOTE_LINES)}px, ${LIST_MAX})` }}>
          <NoteList label={listLabel} notes={notes} lines={NOTE_LINES} picked={picked} onPick={onPick} />
        </div>
      )}
    </section>
  );
}

export default NoteDrawer;
