import type { IDocument } from "@satd/model";

import type { IMenuItem } from "../types/menu.type.ts";

import { undoLabel } from "@satd/history";
import { changeSetting, settleSettings } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { toRows } from "../../test/menu.ts";
import { follow, keepPalettes, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { editPrefabAlone, giveCopy, makeCard, readGiven } from "../../test/settings.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { toControlItem } from "./control.helper.ts";
import { listSettingControls } from "./given.helper.ts";
import { ROOT_PAGE } from "./root.helper.ts";
import { openTrial } from "./trial.helper.ts";



const CARD = makeCard();

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * List what the menu finds
 *
 * @param text - What is typed
 * @returns The rows
 */
function find(text: string): ReadonlyArray<IMenuItem> {
  return toRows(ROOT_PAGE.list(text));
}

/**
 * @description
 * Do what the first row says that the menu has for what is typed
 *
 * @param text - What is typed
 * @returns What the step is called
 */
function run(text: string): string | null {
  find(text)[0]?.run?.();

  return undoLabel(useDocumentStore.getState().history);
}

describe("the settings of a prefab in the command menu", () => {
  it("should be found by their names on its tab, with what they are, and be set by typing it", () => {
    editPrefabAlone(CARD);

    expect(listSettingControls().map(toControlItem).map(({ place, title, value }) => [title, value, place])).toEqual([
      ["Name", "Pistol", "Settings of this prefab"],
      ["Price", "$1,200", "Settings of this prefab"],
      ["Accent", "0xF2C14EFF", "Settings of this prefab"],
      ["Stock", "80", "Settings of this prefab"],
      ["Corner", "0", "Settings of this prefab"],
    ]);
    expect(find("accent")[0]?.title).toBe("Accent");
    expect(run("accent #FF0000")).toBe("Change Accent");
    expect(read().textdraws.find(({ id }) => id === "price")?.color).toBe(0xFF0000FF);

    expect(run("stock 400")).toBe("Change Stock");
    expect(read().settings?.find(({ id }) => id === "stock")?.value).toBe(100);

    expect(run("price $5")).toBe("Change Price");
    expect(read().textdraws.find(({ id }) => id === "price")?.text).toBe("$5");
  });
});

describe("the settings of a copy in the command menu", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    knowPrefabs(CARD);
    editCopies(nest("other"), CARD, 0, 100);
    selectUnits([toGroupUnit("Card 2")]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should be there while copies are selected, and set on those alone", () => {
    expect(listSettingControls().map(({ place, title }) => `${title}, ${place ?? ""}`)).toContain("Accent, Copy of Card");
    expect(run("accent #FF0000")).toBe("Change Accent");
    expect([readGiven("Card", "accent"), readGiven("Card 2", "accent")]).toEqual([null, 0xFF0000FF]);

    selectUnits([toGroupUnit("Card"), toGroupUnit("Card 2")]);
    expect(listSettingControls().map(toControlItem).find(({ title }) => title === "Accent")?.value).toBe("Mixed");

    useDocumentStore.getState().select([]);
    expect(listSettingControls()).toEqual([]);
  });

  it("should follow a color of a palette, and show one on the canvas before it is chosen", () => {
    keepPalettes(SHOP);

    const control = listSettingControls().find(({ title }) => title === "Accent")!;
    const gold = toRows(toControlItem(control).open!().list("gold"))[0]!;
    const trial = openTrial(control.trial!);

    trial.show(gold.show!);
    vi.runAllTimers();
    expect(read().textdraws.find(({ name }) => name === "price2")?.named).toEqual({ color: follow("gold") });
    expect(listSettingControls().map(toControlItem).find(({ title }) => title === "Accent")?.isNamed).toBe(false);

    trial.stop();
    expect(readGiven("Card 2", "accent")).toBeNull();

    gold.run!();
    expect(read().groups.find(({ id }) => id === "Card 2")?.copy?.named).toEqual({ accent: follow("gold") });
  });

  it("should be put back by their names", () => {
    expect(find("put back name").map(({ title }) => title)).not.toContain("Put back Name");

    giveCopy("Card 2", "name", "Rifle");
    expect(run("put back name")).toBe("Put back");
    expect(readGiven("Card 2", "name")).toBeNull();
  });

  it("should say why nothing can be set on a copy that is behind", () => {
    const document = settleSettings(CARD.document, changeSetting(CARD.document, "name", { given: { value: "Knife" } }));

    knowPrefabs({ ...CARD, document, version: 2000, shaped: 2000 });
    expect(find("accent").find(({ title }) => title === "Accent")?.problem).toBe("It is brought up to date first");
  });
});
