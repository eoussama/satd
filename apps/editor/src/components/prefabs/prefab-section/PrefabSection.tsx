import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { listGroupTextDraws } from "@satd/model";
import { readParts } from "@satd/prefab";
import { useId, useRef } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { explainKept, isEarly, isLate, putBackOn } from "../../../core/prefab/copies.helper.ts";
import { describeChanges } from "../../../core/prefab/describe.helper.ts";
import { hasGiven, takesGiven } from "../../../core/prefab/given.helper.ts";
import { useMeantCopies } from "../../../hooks/meant-copies.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import CommandTextButton from "../../generic/command-text-button/CommandTextButton.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import CopySettings from "../copy-settings/CopySettings.tsx";
import PrefabChange from "../prefab-change/PrefabChange.tsx";



/**
 * @description
 * The section of the properties for a copy of a prefab, or for something in one: which prefab it is of, that it is behind where it is, with the way to bring it up to date,
 * or that this browser has an older one, its settings, the way to the original and the way to follow nothing anymore, and all that was changed on it by hand, each with the button that puts it back.
 * Of something in a copy it lists what was changed on that alone.
 *
 * @returns The rendered section, or null when nothing of a copy is selected
 */
function PrefabSection(): TNullable<JSX.Element> {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const copies = useMeantCopies();
  const document = useSettledDocument(state => state.history.present.state);
  const [first, ...others] = copies;

  if (first === undefined) {
    return null;
  }

  const names = [...new Set(copies.map(({ prefab }) => prefab.document.name))];
  const isWhole = copies.every(({ parts }) => parts === null);
  const hasLate = copies.some(isLate);
  const hasEarly = copies.some(isEarly);
  const changes = others.length === 0 ? describeChanges(document, first) : [];
  const isGrown = listGroupTextDraws(document, [first.id]).length > (readParts(document).get(first.id)?.textdraws.size ?? 0);
  const count = copies.length === 1 ? "" : `${copies.length} copies of `;

  return (
    <section aria-labelledby={id} data-slot="prefab-section" className="flex flex-col gap-1.5 border-b px-3 py-2.5">
      <h3 id={id} className="flex h-5 min-w-0 items-center gap-1.5 text-xs font-semibold">
        <KindIcon kind={EToolKind.PREFAB} className="size-3.5 shrink-0" />
        <span className="truncate" title={names.join(", ")}>{`${count}${isWhole ? count === "" ? "Copy of " : "" : count === "" ? "In a copy of " : ""}${names.length === 1 ? names.join("") : `${names.length} prefabs`}`}</span>
      </h3>

      {hasLate && (
        <div className="flex items-center gap-2 text-xs">
          <p className="min-w-0 flex-1 text-pretty text-muted-foreground">The prefab was changed since.</p>
          <div className="flex shrink-0"><CommandTextButton command={ECommand.UPDATE_COPY} hint="Have it follow the prefab as that is now, but for what was changed on it" /></div>
        </div>
      )}

      {hasEarly && <p className="text-xs text-pretty text-muted-foreground">{copies.length === 1 ? "The prefab in this browser is older than this copy." : "The prefab in this browser is older than some of them."}</p>}

      <CopySettings copies={copies} />

      <div className="flex gap-1.5">
        <CommandTextButton command={ECommand.EDIT_PREFAB} hint="Open the prefab on a tab of its own. Its copies follow what you change." />
        <CommandTextButton command={ECommand.MAKE_UNIQUE} hint={isWhole ? "Turn it into a plain group that follows nothing" : "Turn the copy around it into a plain group that follows nothing"} />
      </div>

      {others.length > 0 || changes.length > 0 || hasGiven(copies)
        ? (
            <>
              {changes.length > 0 && (
                <ul ref={listRef} tabIndex={-1} aria-label="Changed on this copy" className="flex max-h-40 flex-col overflow-y-auto focus-frame">
                  {changes.map(difference => (
                    <PrefabChange
                      key={difference.key}
                      difference={difference}
                      problem={explainKept(first)}
                      hint="Put it back as the prefab has it"
                      onPutBack={() => {
                        // The button goes with what it put back, and the focus would go with it.
                        listRef.current?.focus();
                        putBackOn([[first, [difference.change]]]);
                      }}
                    />
                  ))}
                </ul>
              )}

              <div className="flex"><CommandTextButton command={ECommand.PUT_BACK} hint="Have all of it be as the prefab has it again" /></div>
            </>
          )
        : <p className="text-xs text-pretty text-muted-foreground">{takesGiven(first) ? "It has what the copy was given. Nothing else was changed on it." : !isWhole || hasLate || hasEarly ? "Nothing was changed on it." : isGrown ? "It is as the original, with something put into it." : "It is as the original, in its own place."}</p>}
    </section>
  );
}

export default PrefabSection;
