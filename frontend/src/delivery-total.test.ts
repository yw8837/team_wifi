import { describe, expect, it } from "vitest";
import { baseDeliveryTotal } from "./groupbuys";

describe("기본 배송비 포함 금액", () => {
  const offer = { price: 10000, shipping_fee: 0 };
  it("distinguishes free and unknown shipping", () => {
    expect(baseDeliveryTotal(offer)).toBe(10000);
    expect(baseDeliveryTotal({ ...offer, shipping_fee: null })).toBeNull();
    expect(baseDeliveryTotal({ ...offer, price: null })).toBeNull();
    expect(baseDeliveryTotal({ ...offer, shipping_fee: 3000 })).toBe(13000);
  });
  it("applies the inclusive shipping threshold for one listed unit", () => {
    const conditional = { ...offer, shipping_fee: null, fulfillment_notes: ["배송비 3,000원 · 10,000원 이상 구매 시 무료"] };
    expect(baseDeliveryTotal(conditional)).toBe(10000);
    expect(baseDeliveryTotal({ ...conditional, price: 9999 })).toBe(12999);
    expect(baseDeliveryTotal({ ...conditional, shipping_fee: 5000 })).toBeNull();
    expect(baseDeliveryTotal({ ...offer, order_minimum: 2 })).toBeNull();
    expect(baseDeliveryTotal({ ...offer, order_step: 2 })).toBeNull();
  });
});
