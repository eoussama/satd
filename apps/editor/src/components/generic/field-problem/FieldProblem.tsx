import type { JSX } from "react";

import type { IFieldProblemProps } from "../../../core/types/props/field-problem.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * What is wrong with what is typed in a field, in words, right under it and over what is below. A screen reader is told at once.
 * What it stands in is to be positioned.
 *
 * @param props - The field problem props
 * @returns The rendered words
 */
function FieldProblem(props: IFieldProblemProps): JSX.Element {
  const { id, message, className } = props;

  return (
    <p id={id} role="alert" className={cn("absolute top-full right-0 z-10 mt-1 w-max max-w-60 rounded-md border border-destructive/60 bg-popover px-2 py-1 text-xs text-destructive shadow-md", className)}>
      {message}
    </p>
  );
}

export default FieldProblem;
