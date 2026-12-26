import type { JSX } from "react";

import type { IMarkIconsProps } from "../../../core/types/props/mark-icons.props.type.ts";

import { ESeverity } from "@satd/model";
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
      <IssueMark severity={ESeverity.ERROR} />
      <IssueMark severity={ESeverity.WARNING} />
    </div>
  );
}

export default MarkIcons;
