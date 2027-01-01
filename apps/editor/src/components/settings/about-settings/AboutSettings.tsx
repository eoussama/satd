import type { JSX } from "react";

import { Coffee, ExternalLink, Heart } from "lucide-react";
import { BACKGROUNDS_URL, LICENSE_NAME, LICENSE_URL, NOTICES_FILE, REPOSITORY_URL, SPONSOR_URL } from "../../../core/consts/about.const.ts";
import { REFERENCE_LINKS } from "../../../core/consts/reference.const.ts";
import { SCENES } from "../../../core/consts/scene.const.ts";
import TipLink from "../../generic/tip-link/TipLink.tsx";
import WebLink from "../../generic/web-link/WebLink.tsx";
import AppStatus from "../app-status/AppStatus.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";



/**
 * @description
 * What a link of the section is styled with: the text of the interface, underlined, with a ring while it has the focus
 */
const LINK_CLASS = "relative inline-flex w-fit items-center gap-1 rounded-sm underline decoration-muted-foreground/50 underline-offset-3 hover:decoration-foreground focus-frame after:absolute after:inset-x-0 after:-inset-y-1 [&_svg]:size-3 [&_svg]:text-muted-foreground";

/**
 * @description
 * What a way to support the author is styled with: a link that looks like a small outlined button
 */
const SUPPORT_CLASS = "inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-input px-2 text-xs font-medium whitespace-nowrap transition-colors select-none hover:bg-muted active:bg-accent focus-frame [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/**
 * @description
 * The about section of the settings: what the editor is, its version and its license, how it stands as an app, where its code and the references
 * it is built from are read, how its author is supported, and what it does with the game's files. It ships none of them: no file of the game is in it,
 * and what it shows of the game it reads from the user's own copy, in the browser, where the files stay.
 * Every link opens in a tab of its own, and one to the web says so when there is no network to open it with.
 * What the editor is made with of others is a file of its own, which needs none.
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
          <dd><WebLink className={LINK_CLASS} href={LICENSE_URL}>{LICENSE_NAME}</WebLink></dd>
        </dl>
      </div>

      <p className="border-b px-4 py-3 text-pretty">
        An editor for the TextDraws of SA-MP and open.mp servers: the texts, boxes, pictures and models a script puts on the screen of a player.
        Lay them out on a canvas, see them the way the game draws them, and export the Pawn code that makes them.
      </p>

      <AppStatus />

      <SettingGroup title="The game's files">
        <p className="py-1 text-pretty">
          SATD ships no file of the game. No font, texture or other file made by Rockstar Games is in it or is fetched by it.
        </p>

        {SCENES.length > 0 && (
          <p className="py-1 text-pretty">
            The backgrounds it comes with are pictures of the game that others took and gave away. What they show belongs to Rockstar Games and Take-Two Interactive,
            which have nothing to do with SATD. They are for non-commercial use, and not under its license.
            {" "}
            <WebLink className={LINK_CLASS} href={BACKGROUNDS_URL}>Who made them</WebLink>
          </p>
        )}

        <p className="py-1 text-pretty text-muted-foreground">
          What it shows of the game it reads from your own copy of the game's files, in your browser. The files stay on your computer,
          as do your projects: SATD sends nothing anywhere.
        </p>
      </SettingGroup>

      <SettingGroup title="Source">
        <div className="flex flex-col py-1">
          <WebLink className={LINK_CLASS} href={REPOSITORY_URL}>
            Repository
            <ExternalLink />
          </WebLink>

          <span className="text-xs text-muted-foreground">The code of the editor and of its packages, on GitHub.</span>
        </div>

        {/* The build writes the file, and the browser keeps it with the editor. The development server has none. */}
        {import.meta.env.PROD && (
          <div className="flex flex-col py-1">
            <a tabIndex={0} className={LINK_CLASS} href={`./${NOTICES_FILE}`} target="_blank" rel="noreferrer">
              Third-party notices
              <ExternalLink />
            </a>

            <span className="text-xs text-muted-foreground">The work of others the editor is made with, and the licenses it is under.</span>
          </div>
        )}
      </SettingGroup>

      <SettingGroup title="Support">
        <p className="py-1 text-pretty text-muted-foreground">
          SATD is free, and its code is open. If it is of use to you, you can support the work on it.
        </p>
        <div className="flex flex-wrap gap-2 py-1">
          <TipLink className={SUPPORT_CLASS}>
            <Coffee />
            Leave a tip
          </TipLink>
          <WebLink className={SUPPORT_CLASS} href={SPONSOR_URL}>
            <Heart />
            Sponsor on GitHub
          </WebLink>
        </div>
      </SettingGroup>

      <SettingGroup title="References">
        {REFERENCE_LINKS.map(link => (
          <div key={link.url} className="flex flex-col py-1">
            <WebLink className={LINK_CLASS} href={link.url}>
              {link.title}
              <ExternalLink />
            </WebLink>

            <span className="text-xs text-muted-foreground">{link.hint}</span>
          </div>
        ))}
      </SettingGroup>
    </div>
  );
}

export default AboutSettings;
