import type { ICatalogModel } from "@satd/catalog";

import type { IModelTileProps } from "../../../core/types/props/model-tile.props.type.ts";

import { findCatalogModel } from "@satd/catalog";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { watchPortrait } from "../../../core/model/portrait.helper.ts";
import ModelTile from "./ModelTile.tsx";



vi.mock("../../../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn(() => () => {}) }));

const PROPS: IModelTileProps = { model: findCatalogModel(411) as ICatalogModel, index: 3, selected: false, isStop: true, isPictured: true, onPick: () => {} };

describe("the tile of a model", () => {
  beforeEach(() => {
    vi.mocked(watchPortrait).mockClear();
  });

  it("should show the name and the number of the model, and pick it", () => {
    const onPick = vi.fn();

    render(<ModelTile {...PROPS} onPick={onPick} />);

    const tile = screen.getByRole("button", { name: "Infernus (411)" });

    expect(tile.textContent).toBe("Infernus411");
    expect(tile.title).toBe("Infernus (411), infernus");
    expect(tile.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(tile);
    expect(onPick).toHaveBeenCalledOnce();
  });

  it("should show a picture of the model", () => {
    render(<ModelTile {...PROPS} />);

    expect(watchPortrait).toHaveBeenCalledExactlyOnceWith(411, expect.any(Function));
  });

  it("should ask for no picture where none can be made", () => {
    render(<ModelTile {...PROPS} isPictured={false} selected />);

    expect(watchPortrait).not.toHaveBeenCalled();
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });
});
