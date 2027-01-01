import { tryCatch } from "@eoussama/core";
import { watchInstall } from "./core/app/install.helper.ts";
import { startLanguage } from "./core/language/start.helper.ts";

import "./styles/main.css";



// A browser offers to install the editor once, as soon as the page has loaded, which is often before the editor shows.
watchInstall();

// What the editor says is read as its files are, so it speaks the right language before any of them is there.
void tryCatch(async () => {
  await startLanguage();

  const { startEditor } = await import("./editor.tsx");

  await startEditor();
}).then(([error]) => {
  // There is nothing yet that could say it in another language, or show it any better.
  if (error !== null) {
    reportError(error);
    document.getElementById("root")?.replaceChildren(Object.assign(document.createElement("p"), { role: "alert", className: "fixed inset-x-0 top-8 text-center", textContent: "SATD could not be loaded. Look at your connection, then reload the page." }));
  }
});
