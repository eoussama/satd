import type { JSX } from "react";

import type { IMarkIconsProps } from "../../../core/types/props/mark-icons.props.type.ts";

import { MARK_SEVERITIES } from "../../../core/code/note.helper.ts";
import IssueMark from "../issue-mark/IssueMark.tsx";



/**
 * @description
 * The marks of issues, rendered once and out of sight, for a field of code to copy beside its lines with copyMark: such a field draws itself.
 *
 * @param props - The mark icons props
 * @returns The rendered icons
 */
function MarkIcons(props: IMarkIconsProps): JSX.Element {
  const { ref } = props;

  return (
    <div ref={ref} hidden>
      {MARK_SEVERITIES.map(severity => <IssueMark key={severity} severity={severity} />)}
    </div>
  );
}

export default MarkIcons;
