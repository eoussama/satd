import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { useState } from "react";
import { RECENT_SHOWN } from "../../../core/consts/start.const.ts";
import { listPlain } from "../../../core/project/kind.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { Button } from "../../ui/button.tsx";
import RecentProject from "../recent-project/RecentProject.tsx";
import StartSection from "../start-section/StartSection.tsx";



/**
 * @description
 * The part of the start page to go on where one was: the projects the browser keeps, the one edited last first. A row of them shows, and all of them once that is asked for.
 * How long ago each was edited is counted from when the page shows.
 *
 * @returns The rendered section, or null while the browser keeps no project
 */
function StartRecent(): TNullable<JSX.Element> {
  const projects = listPlain(useProjectStore(state => state.projects));
  const tabs = useTabsStore(state => state.tabs);
  const [now] = useState(() => Date.now());
  const [isWhole, setIsWhole] = useState(false);
  const isMore = projects.length > RECENT_SHOWN;

  if (projects.length === 0) {
    return null;
  }

  return (
    <StartSection
      title={t("start.recent")}
      action={isMore && (
        <Button variant="ghost" size="sm" aria-expanded={isWhole} onClick={() => setIsWhole(!isWhole)}>
          {isWhole ? t("start.showLess") : t("start.allCountProjects", { count: projects.length })}
        </Button>
      )}
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3">
        {(isWhole ? projects : projects.slice(0, RECENT_SHOWN)).map(project => (
          <RecentProject key={project.id} project={project} isOpen={tabs.some(tab => tab.id === project.id)} now={now} />
        ))}
      </div>
    </StartSection>
  );
}

export default StartRecent;
