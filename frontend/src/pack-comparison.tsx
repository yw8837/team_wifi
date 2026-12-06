import { money } from "./api";

type Pack = { count: number; price: number };
type Series = { name: string; unit: string; packs: Map<number, Pack>; ambiguous: boolean };

// Compare quantities only when the seller repeats the exact option name and count unit.
export function comparablePacks(labels: readonly string[]) {
  const series = new Map<string, Series>();
  for (const label of labels) {
    const match = /^([^\d+×*/·]+?)\s+([1-9]\d{0,4})\s*(팩|개|매|권|포|병|통|봉|장|박스)\s*·\s*([1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{0,8})원$/.exec(label.trim());
    if (!match) continue;
    const [, rawName, quantity, unit, amount] = match;
    const name = rawName.trim();
    const key = name + "|" + unit;
    const group = series.get(key) ?? { name, unit, packs: new Map<number, Pack>(), ambiguous: false };
    const count = Number(quantity), price = Number(amount.replaceAll(",", ""));
    const previous = group.packs.get(count);
    if (previous && previous.price !== price) group.ambiguous = true;
    group.packs.set(count, { count, price });
    series.set(key, group);
  }
  return [...series.values()].filter(group => !group.ambiguous && group.packs.size > 1);
}

export function PackComparison({ labels }: { labels: string[] }) {
  const groups = comparablePacks(labels);
  if (!groups.length) return null;
  return <section className="pack-comparison" aria-label="구성별 가격 비교">
    <h2>몇 개를 사면 얼마일까요?</h2>
    {groups.map(({ name, unit, packs }) => <table key={name + unit}>
      <caption>{name}</caption>
      <thead><tr><th scope="col">수량</th><th scope="col">상품 금액</th><th scope="col">1{unit}당</th></tr></thead>
      <tbody>{[...packs.values()].sort((a, b) => a.count - b.count).map(pack =>
        <tr key={pack.count}><th scope="row">{pack.count}{unit}</th><td>{money(pack.price)}</td>
          <td>{money(Math.round(pack.price / pack.count))}</td></tr>)}</tbody>
    </table>)}
    <p className="hint">판매처 옵션 가격 기준입니다. 배송비는 제외하고 단가는 원 단위로 반올림했어요.</p>
  </section>;
}
