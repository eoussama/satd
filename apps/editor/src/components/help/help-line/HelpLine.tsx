import type { JSX } from "react";

import type { IHelpLineProps } from "../../../core/types/props/help-line.props.type.ts";



/**
 * @description
 * A line of the help that leads somewhere. What it says breaks onto another one where it is too long for the panel.
 *
 * @param props - The help line props
 * @returns The rendered button
 */
function HelpLine(props: IHelpLineProps): JSX.Element {
  const { icon, title, label, note, onClick } = props;

  return (
    <button type="button" tabIndex={0} aria-label={label} className="flex min-h-7 w-full cursor-pointer items-start gap-2.5 rounded-md px-2 py-1 text-start text-sm transition-colors hover:bg-muted active:bg-accent focus-frame [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0" onClick={onClick}>
      {icon}
      <span className="min-w-0 flex-1 text-pretty">{title}</span>
      {note !== undefined && <span className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">{note}</span>}
    </button>
  );
}

export default HelpLine;
