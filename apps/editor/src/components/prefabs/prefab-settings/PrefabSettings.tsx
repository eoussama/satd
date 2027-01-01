import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { SlidersHorizontal } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { listOwnTargets } from "../../../core/prefab/setting.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import PrefabSettingRow from "../prefab-setting-row/PrefabSettingRow.tsx";



/**
 * @description
 * The section of the properties with the settings of a prefab, the first one on its tab while nothing is selected: what each copy can have its own of, each with its value,
 * which is that of everything that takes it. With none it says how one is made.
 *
 * @returns The rendered section
 */
function PrefabSettings(): JSX.Element {
  const document = useSettledDocument(state => state.history.present.state);
  const [renaming, setRenaming] = useState<TNullable<string>>(null);
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const nextRef = useRef<TNullable<string>>(null);
  const targets = listOwnTargets(document);

  // What was taken out took its menu with it, which had the keys. What is in its place has them then, or the section where there is nothing left.
  useLayoutEffect(() => {
    if (nextRef.current !== null) {
      const row = Array.from(sectionRef.current?.querySelectorAll<HTMLElement>("[data-setting]") ?? []).find(({ dataset }) => dataset.setting === nextRef.current);

      nextRef.current = null;
      (row?.querySelector<HTMLElement>("[aria-haspopup=menu]") ?? sectionRef.current)?.focus();
    }
  });

  const [before, after] = t("prefabs.eachCopyCanHaveItsOwnColor", { icon: "\0" }).split("\0");

  return (
    <section ref={sectionRef} tabIndex={-1} aria-labelledby={headingId} data-slot="prefab-settings" className="flex flex-col gap-1.5 border-b px-3 py-2.5 focus-frame [--frame-offset:-2px]">
      <div className="flex h-5 items-center">
        <h3 id={headingId} className="text-xs font-semibold">{t("prefabs.settingsOfThisPrefab")}</h3>
      </div>

      {targets.map((target, index) => (
        <PrefabSettingRow
          key={target.setting.id}
          target={target}
          isFirst={index === 0}
          isLast={index === targets.length - 1}
          isRenaming={renaming === target.setting.id}
          onRename={isRenaming => setRenaming(isRenaming ? target.setting.id : null)}
          onRemove={() => {
            nextRef.current = (targets[index + 1] ?? targets[index - 1])?.setting.id ?? "";
          }}
        />
      ))}

      {targets.length === 0 && (
        <p className="text-xs text-pretty text-muted-foreground">
          {before}
          <SlidersHorizontal role="img" aria-label={t("prefabs.withTheSliders")} className="inline size-3.5 align-[-0.1875rem]" />
          {after}
        </p>
      )}
    </section>
  );
}

export default PrefabSettings;
