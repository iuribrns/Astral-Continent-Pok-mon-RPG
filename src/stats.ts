type Individual = {
  sid: number;
  level: number;
  iv: number[];
  ev: number[];
  mod: number[];
  manual: (number | "")[];
};
type Nature = { increased_stat_id: number; decreased_stat_id: number };
export function calculate(
  m: Individual,
  base: number[],
  nature: Nature,
  gen: number,
) {
  return base.map((b, i) => {
    if (m.manual[i] !== "") return m.manual[i];
    if (!i && m.sid === 292) return 1;
    const n = Math.floor(
      ((2 * b + m.iv[i] + Math.floor(m.ev[i] / 4)) * m.level) / 100,
    );
    let ratio = 100;
    if (gen >= 3 && nature.increased_stat_id !== nature.decreased_stat_id)
      ratio =
        nature.increased_stat_id === i + 1
          ? 110
          : nature.decreased_stat_id === i + 1
            ? 90
            : 100;
    return Math.max(
      1,
      (i === 0 ? n + m.level + 10 : Math.floor(((n + 5) * ratio) / 100)) +
        m.mod[i],
    );
  });
}
export function factor(
  chart: Record<string, number>,
  attack: number,
  types: number[],
) {
  return types.reduce((n, t) => n * (chart[attack + "-" + t] ?? 1), 1);
}
