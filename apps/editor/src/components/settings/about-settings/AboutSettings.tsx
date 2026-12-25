import type { JSX } from "react";

import { ExternalLink } from "lucide-react";
import { LICENSE_NAME, LICENSE_URL, REFERENCE_LINKS, REPOSITORY_URL } from "../../../core/consts/about.const.ts";
import SettingGroup from "../setting-group/SettingGroup.tsx";



/**
 * @description
 * What a link of the section is styled with: the text of the interface, underlined, with a ring while it has the focus
 */
const LINK_CLASS = "inline-flex w-fit items-center gap-1 rounded-sm underline decoration-muted-foreground/50 underline-offset-3 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring/60 [&_svg]:size-3 [&_svg]:text-muted-foreground";

/**
 * @description
 * The about section of the settings: what the editor is, its version and its license, where its code and the references
 * it is built from are read, and what it does with the game's files. It ships none of them: nothing of the game is in it,
 * and what it shows of the game it reads from the user's own copy, in the browser, where the files stay.
 * Every link opens in a tab of its own.
 *
 * @returns The rendered section
 */
function AboutSettings(): JSX.Element {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex items-center gap-3 border-b px-4 py-4">
        <img className="block size-10" src="./favicon.svg" alt="" width="40" height="40" draggable={false} />

        <div className="flex flex-col">
          <span className="text-sm font-semibold">SATD</span>
          <span className="text-xs text-muted-foreground">San Andreas Textdraw Editor</span>
        </div>

        <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-xs">
          <dt className="text-muted-foreground">Version</dt>
          <dd className="tabular-nums">{__APP_VERSION__}</dd>
          <dt className="text-muted-foreground">License</dt>
          <dd><a className={LINK_CLASS} href={LICENSE_URL} target="_blank" rel="noreferrer">{LICENSE_NAME}</a></dd>
        </dl>
      </div>

      <SettingGroup title="The game's files">
        <p className="py-1 text-pretty">
          SATD ships nothing of the game's. No font, texture or other file made by Rockstar Games is in it or is fetched by it.
        </p>

        <p className="py-1 text-pretty text-muted-foreground">
          What it shows of the game it reads from your own copy of the game's files, in your browser. The files stay on your computer:
          nothing of them is uploaded or kept anywhere else.
        </p>
      </SettingGroup>

      <SettingGroup title="Source">
        <div className="flex flex-col py-1">
          <a className={LINK_CLASS} href={REPOSITORY_URL} target="_blank" rel="noreferrer">
            Repository
            <ExternalLink />
          </a>

          <span className="text-xs text-muted-foreground">The code of the editor and of its packages, on GitHub.</span>
        </div>
      </SettingGroup>

      <SettingGroup title="References">
        {REFERENCE_LINKS.map(link => (
          <div key={link.url} className="flex flex-col py-1">
            <a className={LINK_CLASS} href={link.url} target="_blank" rel="noreferrer">
              {link.title}
              <ExternalLink />
            </a>

            <span className="text-xs text-muted-foreground">{link.hint}</span>
          </div>
        ))}
      </SettingGroup>
    </div>
  );
}

export default AboutSettings;
