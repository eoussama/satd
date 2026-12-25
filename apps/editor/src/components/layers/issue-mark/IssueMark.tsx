import type { JSX } from "react";

import type { IIssueMarkProps } from "../../../core/types/props/issue-mark.props.type.ts";

import { ESeverity } from "@satd/model";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The mark of an issue: a circle in the color of an error, or a triangle in the color of a warning.
 * The two differ by their shape as well as by their color, for whoever cannot tell the colors apart.
 * It is decoration: what it stands beside says in words what is wrong.
 *
 * @param props - The issue mark props
 * @returns The rendered mark
 */
function IssueMark(props: IIssueMarkProps): JSX.Element {
  const { severity, className } = props;
  const Icon = severity === ESeverity.ERROR ? CircleAlert : TriangleAlert;

  return (
    <Icon
      aria-hidden="true"
      data-severity={severity === ESeverity.ERROR ? "error" : "warning"}
      className={cn("size-3.5 shrink-0", severity === ESeverity.ERROR ? "text-destructive" : "text-warning", className)}
    />
  );
}

export default IssueMark;
