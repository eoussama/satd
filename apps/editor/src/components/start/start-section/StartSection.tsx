import type { JSX } from "react";

import type { IStartSectionProps } from "../../../core/types/props/start-section.props.type.ts";

import { useId } from "react";



/**
 * @description
 * A section of the start page: its heading, with what there is to say of it and to do with all of it, and what is in it
 *
 * @param props - The start section props
 * @returns The rendered section
 */
function StartSection(props: IStartSectionProps): JSX.Element {
  const { title, note, action, children } = props;
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <div className="flex min-h-7 items-center gap-2.5">
        <h2 id={titleId} className="shrink-0 text-sm font-semibold">{title}</h2>
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{note}</p>
        {action}
      </div>

      {children}
    </section>
  );
}

export default StartSection;
