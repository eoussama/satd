import type { JSX } from "react";

import type { IMarkedTextProps } from "../../../core/types/props/marked-text.props.type.ts";



/**
 * @description
 * A text of which some letters are marked: the ones that answer to what is searched for. They are heavier than the rest,
 * which steps back a little. A text with no mark is as it is.
 *
 * @param props - The marked text props
 * @returns The rendered text
 */
function MarkedText(props: IMarkedTextProps): JSX.Element {
  const { text, marks } = props;

  if (marks.length === 0) {
    return <>{text}</>;
  }

  return (
    <span className="text-foreground/75">
      {marks.map(([start, end], index) => (
        <span key={start}>
          {text.slice(marks[index - 1]?.[1] ?? 0, start)}
          <mark className="bg-transparent font-semibold text-foreground">{text.slice(start, end)}</mark>
        </span>
      ))}
      {text.slice(marks.at(-1)?.[1] ?? 0)}
    </span>
  );
}

export default MarkedText;
