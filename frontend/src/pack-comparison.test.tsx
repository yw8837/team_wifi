import { describe, expect, it } from "vitest";
import { comparablePacks } from "./pack-comparison";

describe("seller pack comparison", () => {
  it("keeps only comparable quantities and deduplicates identical options", () => {
    const groups = comparablePacks(["퓨레 8팩 · 30,900원", "퓨레 8팩 · 30,900원", "퓨레 20팩 · 67,300원", "다른 맛 8팩 · 15,000원", "퓨레 20병 · 10,000원"]);
    expect(groups).toHaveLength(1);
    expect([...groups[0].packs.values()]).toEqual([{count:8,price:30900},{count:20,price:67300}]);
  });
  it("skips conflicting prices, bundles, zero quantities and malformed amounts", () => {
    expect(comparablePacks(["퓨레 8팩 · 3,000원","퓨레 8팩 · 4,000원","퓨레 12팩 · 5,000원","퓨레 8+2팩 · 30,000원","퓨레 0팩 · 2,000원","퓨레 2팩 · 12,34원"])).toEqual([]);
  });
});
