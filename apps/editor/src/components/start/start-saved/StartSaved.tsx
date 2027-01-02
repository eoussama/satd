import type { JSX } from "react";

import { t } from "@satd/language";
import { Search } from "lucide-react";
import { useState } from "react";
import { editPrefab } from "../../../core/prefab/copies.helper.ts";
import { listTemplates } from "../../../core/project/kind.helper.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import PrefabTile from "../../prefabs/prefab-tile/PrefabTile.tsx";
import { Input } from "../../ui/input.tsx";
import SavedPalette from "../saved-palette/SavedPalette.tsx";
import SavedTemplate from "../saved-template/SavedTemplate.tsx";
import StartSection from "../start-section/StartSection.tsx";



/**
 * @description
 * What the user saved in this browser for every project, in one place: templates, prefabs and palettes, to use, rename, save to a file and delete.
 * A search goes through the names of all of them. What there is none of is left out, and with nothing at all the page says how each comes to be here.
 *
 * @returns The rendered sections
 */
function StartSaved(): JSX.Element {
  const [query, setQuery] = useState("");
  const isMeant = (name: string): boolean => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const allTemplates = listTemplates(useProjectStore(state => state.projects));
  const allPrefabs = usePrefabStore(state => state.prefabs);
  const allPalettes = usePaletteStore(state => state.palettes);
  const isNone = allTemplates.length + allPrefabs.length + allPalettes.length === 0;
  const templates = allTemplates.filter(({ name }) => isMeant(name));
  const prefabs = allPrefabs.filter(({ document }) => isMeant(document.name));
  const palettes = allPalettes.filter(({ name }) => isMeant(name));

  if (isNone) {
    return (
      <div className="flex max-w-prose flex-col gap-2 self-center py-12 text-center text-sm text-pretty text-muted-foreground">
        <p className="font-medium text-foreground">{t("start.nothingIsSavedYet")}</p>
        <p>{t("start.saveAProjectAsATemplate")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="relative w-64 max-w-full">
        <Search aria-hidden="true" className="pointer-events-none absolute inset-s-2 top-1.5 size-4 text-muted-foreground" />
        <Input type="search" aria-label={t("start.findSomethingSaved")} placeholder={t("start.findSomethingSaved")} className="w-full ps-8" value={query} onChange={event => setQuery(event.target.value)} />
      </div>

      {templates.length > 0 && (
        <StartSection title={t("start.yourTemplates")} note={t("start.anyProjectCanBeSavedAsOne")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3">
            {templates.map(template => <SavedTemplate key={template.id} template={template} />)}
          </div>
        </StartSection>
      )}

      {prefabs.length > 0 && (
        <StartSection title={t("common.prefabsTitle")} note={t("start.changeOneAndItsCopiesFollow")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
            {prefabs.map(prefab => (
              <PrefabTile key={prefab.id} prefab={prefab} selected={false} isStop onPick={() => void editPrefab(prefab.id)} onHold={() => undefined} onLeave={() => undefined} />
            ))}
          </div>
        </StartSection>
      )}

      {palettes.length > 0 && (
        <StartSection title={t("common.palettes")} note={t("start.colorsWithNamesForEveryProject")}>
          <div className="flex flex-col overflow-hidden rounded-lg border bg-panel">
            {palettes.map(palette => <SavedPalette key={palette.id} palette={palette} />)}
          </div>
        </StartSection>
      )}

      {templates.length + prefabs.length + palettes.length === 0 && <p role="status" className="py-8 text-center text-sm text-muted-foreground">{t("start.nothingSavedIsCalledQuery", { query: query.trim() })}</p>}
    </>
  );
}

export default StartSaved;
