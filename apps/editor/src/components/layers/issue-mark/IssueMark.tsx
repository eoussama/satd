import type { JSX } from "react";

import type { IIssueMarkProps } from "../../../core/types/props/issue-mark.props.type.ts";

import { ESeverity } from "@satd/model";
import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The mark of an issue: a circle in the color of an error, a triangle in the color of a warning, or the quiet mark of a note.
 * They differ by their shape as well as by their color, for whoever cannot tell the colors apart.
 * It is decoration: what it stands beside says in words what is wrong.
 *
 * @param props - The issue mark props
 * @returns The rendered mark
 */
function IssueMark(props: IIssueMarkProps): JSX.Element {
  const { severity, className } = props;
  const isError = severity === ESeverity.ERROR;
  const Icon = severity === null ? Info : isError ? CircleAlert : TriangleAlert;

  return (
    <Icon
      aria-hidden="true"
      data-severity={formatSeverity(severity).toLowerCase()}
      className={cn("size-3.5 shrink-0", severity === null ? "text-muted-foreground" : isError ? "text-destructive" : "text-warning", className)}
    />
  );
}

export default IssueMark;
