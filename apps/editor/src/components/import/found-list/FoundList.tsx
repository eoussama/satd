import type { JSX } from "react";

import type { IFoundListProps } from "../../../core/types/props/found-list.props.type.ts";

import { getLanguage, joinParts, t } from "@satd/language";
import { FOUND_ROW_HEIGHT } from "../../../core/consts/import.const.ts";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useVirtualList } from "../../../hooks/virtual-list.hook.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";



/**
 * @description
 * The TextDraws that were found in some code, in the order it creates them: the kind of each, the name it gets,
 * what the code calls it where that is not the name, a mark when something is said of it, and the line that creates it.
 * A click on one picks it, for its line to be shown. Only the rows in view are rendered.
 *
 * @param props - The found list props
 * @returns The rendered list
 */
function FoundList(props: IFoundListProps): JSX.Element {
  const { textdraws, picked, onPick } = props;
  const { ref, window, height } = useVirtualList<HTMLUListElement>(textdraws.length, FOUND_ROW_HEIGHT);

  return (
    <ul ref={ref} aria-label={t("import.textdrawsThatWereFound")} className="relative h-full overflow-x-hidden overflow-y-auto">
      <li aria-hidden="true" role="presentation" style={{ height }} />

      {textdraws.slice(window.start, window.end).map((found, offset) => {
        const { textdraw, handle, range, severity } = found;
        const kind = getTextDrawKind(textdraw);

        return (
          <li key={textdraw.id} className="absolute inset-x-0" style={{ top: (window.start + offset) * FOUND_ROW_HEIGHT, height: FOUND_ROW_HEIGHT }}>
            <button
              type="button"
              tabIndex={0}
              title={joinParts([KINDS[kind].title, SCOPE_TITLES[textdraw.scope].toLocaleLowerCase(getLanguage())])}
              aria-current={textdraw.id === picked || undefined}
              className="flex size-full items-center gap-2 px-3 text-start text-xs transition-colors hover:bg-muted focus-frame [--frame-offset:-2px] aria-[current]:bg-selected aria-[current]:shadow-[inset_2px_0_0_var(--primary)] aria-[current]:hover:bg-accent"
              onClick={() => onPick(found)}
            >
              <KindIcon kind={kind} className="size-3.5 shrink-0" />
              <span className="min-w-0 shrink-0 max-w-[60%] truncate font-medium">{textdraw.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{handle === textdraw.name ? "" : handle}</span>
              <span className="sr-only">{`, ${joinParts([KINDS[kind].title, SCOPE_TITLES[textdraw.scope].toLocaleLowerCase(getLanguage()), severity === null ? "" : formatSeverity(severity).toLocaleLowerCase(getLanguage())])}, `}</span>
              {severity !== null && <IssueMark severity={severity} />}
              <span className="shrink-0 text-muted-foreground tabular-nums">{t("common.line", { line: range.start + 1 })}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default FoundList;
