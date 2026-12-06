import { expect, it, vi } from "vitest";
import { loadComparisonOffers, type Groupbuy } from "./groupbuys";
const offer = (id:string, status:Groupbuy["status"]="active") => ({id,status}) as Groupbuy;
const page = (items:Groupbuy[],has_more:boolean) => ({items,has_more,queried_at:""});
it("keeps filters and includes active offers beyond the first result page",async()=>{
 const read=vi.fn().mockResolvedValueOnce(page([offer("a"),offer("x","ended")],true)).mockResolvedValueOnce(page([offer("a"),offer("b")],false));
 expect((await loadComparisonOffers("/release/groupbuys?q=컵&limit=100",read)).map(i=>i.id)).toEqual(["a","b"]);
 expect(new URLSearchParams(read.mock.calls[1][0].split("?")[1]).get("offset")).toBe("2");
 expect(new URLSearchParams(read.mock.calls[1][0].split("?")[1]).get("q")).toBe("컵");
});
it("stops safely when the API repeats the same result page",async()=>{
 await expect(loadComparisonOffers("/release/groupbuys?",vi.fn().mockResolvedValue(page([offer("a")],true)))).rejects.toThrow();
});
