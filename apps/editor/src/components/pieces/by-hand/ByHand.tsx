import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IByHandProps } from "../../../core/types/props/by-hand.props.type.ts";

import { t } from "@satd/language";
import { useRef } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { describeByHand, isHeldByLock } from "../../../core/piece/own.helper.ts";
import { putBackOn } from "../../../core/prefab/copies.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import CommandTextButton from "../../generic/command-text-button/CommandTextButton.tsx";
import PrefabChange from "../../prefabs/prefab-change/PrefabChange.tsx";



/**
 * @description
 * All that was changed by hand on something ready-made, or on the one part of it that is selected, each with the button that puts it back as the settings have it,
 * and one for all of it. It is listed as what was changed on a copy of a prefab is.
 *
 * @param props - What is meant
 * @returns The rendered list, or null where nothing was
 */
function ByHand(props: IByHandProps): TNullable<JSX.Element> {
  const { meant } = props;
  const listRef = useRef<HTMLUListElement>(null);
  const document = useSettledDocument(state => state.history.present.state);

  useSettledDocument(state => state.locked);
  const changes = describeByHand(document, meant);

  if (changes.length === 0) {
    return null;
  }

  return (
    <>
      <ul ref={listRef} tabIndex={-1} aria-label={t("pieces.changedByHand")} className="flex max-h-40 flex-col overflow-y-auto focus-frame">
        {changes.map(difference => (
          <PrefabChange
            key={difference.key}
            difference={difference}
            problem={isHeldByLock(document, meant.group.id, difference.change) ? t("common.itIsLocked") : null}
            hint={t("pieces.putItBackAsTheSettingsHave")}
            onPutBack={() => {
              // The button goes with what it put back, and the focus would go with it.
              listRef.current?.focus();
              putBackOn([], [[meant, [difference.change]]]);
            }}
          />
        ))}
      </ul>

      <div className="flex"><CommandTextButton command={ECommand.PUT_BACK} hint={t("pieces.haveAllOfItBeAsThe")} /></div>
    </>
  );
}

export default ByHand;
